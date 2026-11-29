import Link from "next/link";
import { CompanyLogo } from "@/components/company-logo";
import { getCompanyContext } from "@/lib/lp-data";
import { getCompanyLogoMetrics } from "@/lib/company-logo-metrics";
import { LpBannerPrefetch } from "@/components/lp-banner-prefetch";
import { lpCompanyBanner } from "@/lib/lp-company-detail";
import type { LpInvestmentDto } from "@/lib/lp-data";
import { formatWholeUsd } from "@/lib/lp-format";
import { lpCompanyHref } from "@/lib/lp-company-key";

type CompanyAllocationRow = {
  id: string;
  label: string;
  amount: number;
  detail?: string;
  title?: string;
  href: string;
  searchText: string;
  gift?: boolean;
  logo?: string;
  phrase?: string;
};

function formatWholePercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function formatPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

// Icon-only marks get the company name beside them; wordmarks stand alone.
function logoLabel(row: CompanyAllocationRow) {
  const portfolioLabel = getCompanyContext(row.label)?.logoLabel;
  if (portfolioLabel) return portfolioLabel;
  if (!row.logo || getCompanyLogoMetrics(row.logo)?.kind !== "icon") return undefined;
  return row.label === "Finalizing allocation" ? "H256" : row.label;
}

function buildCompanyAllocationRows(investments: LpInvestmentDto[]): CompanyAllocationRow[] {
  const rows = new Map<string, CompanyAllocationRow & { positionCount: number }>();

  for (const investment of investments) {
    if (investment.vehicleAllocation) {
      const allocation = investment.vehicleAllocation;
      rows.set(`${investment.id}-deployed`, {
        id: `${investment.id}-deployed`,
        label: allocation.deployedCompany,
        amount: allocation.deployedAmount,
        detail: `via H256 · ${formatWholePercent(allocation.deployedShare)}`,
        href: lpCompanyHref(allocation.deployedCompany),
        searchText: `${allocation.deployedCompany} H256 deployed`.toLocaleLowerCase(),
        logo: getCompanyContext(allocation.deployedCompany)?.cardLogo
          ?? `/logos/cards/${allocation.deployedCompany.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`,
        phrase: "Defense tech · via H256",
        positionCount: 1,
      });
      rows.set(`${investment.id}-pending`, {
        id: `${investment.id}-pending`,
        label: "Finalizing allocation",
        amount: allocation.pendingAmount,
        detail: `H256 · ${formatWholePercent(allocation.awaitingShare)}`,
        title: `H256 · Atoms or Applied Intuition · ${formatWholePercent(allocation.awaitingShare)} of vehicle`,
        href: `/lp/investments/${investment.id}`,
        searchText: "H256 finalizing allocation Atoms Applied Intuition",
        logo: investment.logo,
        phrase: "Finalizing allocation",
        positionCount: 1,
      });
      continue;
    }

    const key = `${investment.gift ? "gift:" : ""}${investment.company.toLocaleLowerCase()}`;
    const existing = rows.get(key);
    if (existing) {
      existing.amount += investment.investedCost;
      existing.positionCount += 1;
      existing.detail = `${existing.positionCount} positions`;
      existing.href = lpCompanyHref(investment.company);
      existing.searchText += ` ${investment.round} ${investment.investmentDate}`.toLocaleLowerCase();
      continue;
    }

    rows.set(key, {
      id: investment.id,
      label: investment.company,
      amount: investment.investedCost,
      href: lpCompanyHref(investment.company),
      searchText: `${investment.company} ${investment.round} ${investment.investmentDate}${investment.gift ? " gift" : ""}`.toLocaleLowerCase(),
      positionCount: 1,
      gift: investment.gift,
      // Same artwork as the public /companies grid when the company is listed there.
      logo: getCompanyContext(investment.company)?.cardLogo ?? investment.logo,
      phrase: getCompanyContext(investment.company)?.description,
    });
  }

  return [...rows.values()]
    .map((row) => ({
      id: row.id,
      label: row.label,
      amount: row.amount,
      detail: row.detail,
      title: row.title,
      href: row.href,
      searchText: row.searchText,
      gift: row.gift,
      logo: row.logo,
      phrase: row.phrase,
    }))
    // Gifts sit below every fund-funded position.
    .sort((left, right) =>
      Number(Boolean(left.gift)) - Number(Boolean(right.gift))
        || right.amount - left.amount
        || left.label.localeCompare(right.label));
}

export function LpPortfolioTable({
  investments,
  query,
}: {
  investments: LpInvestmentDto[];
  query?: string;
}) {
  const normalizedQuery = query?.trim().toLocaleLowerCase() || "";
  const companyAllocationRows = buildCompanyAllocationRows(investments);
  const filteredCompanyAllocationRows = normalizedQuery
    ? companyAllocationRows.filter((row) => row.searchText.includes(normalizedQuery))
    : companyAllocationRows;
  const bannerUrls = [...new Set(companyAllocationRows
    .map((row) => (row.label === "Finalizing allocation" ? undefined : lpCompanyBanner(row.label)))
    .filter((url): url is string => Boolean(url)))];
  const totalCapital = investments
    .filter((investment) => !investment.gift)
    .reduce((sum, investment) => sum + investment.investedCost, 0);

  return (
    <section className="lp-portfolio-section" aria-labelledby="lp-portfolio-heading">
      <h2 id="lp-portfolio-heading" className="sr-only">Investments</h2>
      <section className="lp-company-allocation-view" aria-label="Investments by company">
        <LpBannerPrefetch urls={bannerUrls} />
        {filteredCompanyAllocationRows.length > 0 ? (
          <ul className="pf-grid pf-grid--lp">
            {filteredCompanyAllocationRows.map((row) => {
              const tip = row.gift
                ? `${row.label}${row.phrase ? ` · ${row.phrase}` : ""} · Gift · $0 fund cost`
                : `${row.label} · ${formatWholeUsd(row.amount)} · ${formatPercent(row.amount / totalCapital)}${row.detail ? ` · ${row.detail}` : ""}`;
              return (
                <li key={row.id} className={`pf-tile${row.gift ? " pf-tile--gift" : ""}`}>
                  <Link href={row.href} scroll={false} prefetch={false} className="pf-tile-link" title={tip} aria-label={tip}>
                    <span className="pf-tile-logo">
                      {row.label === "Finalizing allocation" ? (
                        // H256's file is a placeholder text SVG; set the name in the lockup face instead.
                        <CompanyLogo name="H256" size="card" decorative />
                      ) : (
                        <CompanyLogo name={row.label} src={row.logo} label={logoLabel(row)} size="card" decorative />
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="lp-table-empty">
            <p>No company allocations match this view.</p>
            <Link href="/lp">Clear search</Link>
          </div>
        )}
      </section>
    </section>
  );
}
