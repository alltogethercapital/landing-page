import Link from "next/link";
import { LpBannerPrefetch } from "@/components/lp-banner-prefetch";
import { lpCompanyBanner } from "@/lib/lp-company-detail";
import type { LpInvestmentDto } from "@/lib/lp-data";
import { formatCompactUsd, formatWholeUsd } from "@/lib/lp-format";
import { lpCompanyHref } from "@/lib/lp-company-key";
import { MscTableHead } from "@/components/msc-table-head";

type CompanyAllocationRow = {
  id: string;
  label: string;
  amount: number;
  detail?: string;
  title?: string;
  href: string;
  searchText: string;
  gift?: boolean;
  /** AUM not yet in a position: no company to open. */
  undeployed?: boolean;
};

function formatWholePercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function formatPercent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function buildCompanyAllocationRows(investments: LpInvestmentDto[], undeployed: number): CompanyAllocationRow[] {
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
        positionCount: 1,
      });
      rows.set(`${investment.id}-balance`, {
        id: `${investment.id}-balance`,
        label: "H256 balance",
        amount: allocation.balanceAmount,
        detail: `H256 · ${formatWholePercent(allocation.awaitingShare)}`,
        title: `H256 · Atoms or Applied Intuition · ${formatWholePercent(allocation.awaitingShare)} of vehicle`,
        href: `/lp/investments/${investment.id}`,
        searchText: "H256 H256 balance Atoms Applied Intuition",
        positionCount: 1,
      });
      continue;
    }

    const key = `${investment.gift ? "gift:" : ""}${investment.company.toLocaleLowerCase()}`;
    // Gifts show fair value at mark, not fund cost ($0) or personal cost.
    // They stay out of AUM, undeployed, percentages, and bar scale.
    const amount = investment.gift ? investment.projection.projectedValue : investment.investedCost;
    const existing = rows.get(key);
    if (existing) {
      existing.amount += amount;
      existing.positionCount += 1;
      existing.detail = `${existing.positionCount} positions`;
      existing.href = lpCompanyHref(investment.company);
      existing.searchText += ` ${investment.round} ${investment.investmentDate}`.toLocaleLowerCase();
      continue;
    }

    rows.set(key, {
      id: investment.id,
      label: investment.company,
      amount,
      href: lpCompanyHref(investment.company),
      searchText: `${investment.company} ${investment.round} ${investment.investmentDate}${investment.gift ? " gift" : ""}`.toLocaleLowerCase(),
      positionCount: 1,
      gift: investment.gift,
      title: investment.gift ? "Fair value at mark, excluded from AUM" : undefined,
    });
  }

  if (undeployed > 0.005) {
    rows.set("undeployed", {
      id: "undeployed",
      label: "Undeployed",
      amount: undeployed,
      title: "AUM not yet in a position",
      href: "",
      searchText: "undeployed cash capital",
      positionCount: 0,
      undeployed: true,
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
      undeployed: row.undeployed,
    }))
    // Undeployed closes the fund-funded rows to AUM; gifts sit below them.
    .sort((left, right) =>
      Number(Boolean(left.gift)) - Number(Boolean(right.gift))
        || Number(Boolean(left.undeployed)) - Number(Boolean(right.undeployed))
        || right.amount - left.amount
        || left.label.localeCompare(right.label));
}

export function LpPortfolioTable({
  investments,
  query,
  aum,
}: {
  investments: LpInvestmentDto[];
  query?: string;
  /** Recorded AUM: the denominator for every share. */
  aum: number;
}) {
  const normalizedQuery = query?.trim().toLocaleLowerCase() || "";
  const fundCost = investments
    .filter((investment) => !investment.gift)
    .reduce((sum, investment) => sum + investment.investedCost, 0);
  const companyAllocationRows = buildCompanyAllocationRows(investments, aum - fundCost);
  const filteredCompanyAllocationRows = normalizedQuery
    ? companyAllocationRows.filter((row) => row.searchText.includes(normalizedQuery))
    : companyAllocationRows;
  const totalCapital = aum;
  // Bars scale to the largest position; Undeployed is not a position, so it never sets the scale.
  const allocationScale = Math.max(...companyAllocationRows.filter((row) => !row.gift && !row.undeployed).map((row) => row.amount), 1);
  const bannerUrls = [...new Set(companyAllocationRows
    .map((row) => (row.label === "H256 balance" ? undefined : lpCompanyBanner(row.label)))
    .filter((url): url is string => Boolean(url)))];

  return (
    <section className="lp-portfolio-section" aria-labelledby="lp-portfolio-heading">
      <h2 id="lp-portfolio-heading" className="sr-only">Investments</h2>
      <section className="lp-company-allocation-view" aria-label="Investments by company">
        <LpBannerPrefetch urls={bannerUrls} />
        <MscTableHead
          className="lp-company-allocation-head"
          columns={[
            { label: "Company", description: "Portfolio company or vehicle." },
            { label: "Amount", description: "Fund cost, or undeployed capital." },
            { label: "AUM share", description: "Row amount ÷ AUM." },
          ]}
        />
        {filteredCompanyAllocationRows.length > 0 ? (
          <div className="lp-figure-bars" role="list" aria-label="Allocation by company across AUM">
            {filteredCompanyAllocationRows.map((row) => row.gift ? (
              <div
                key={row.id}
                className="lp-figure-bar-row lp-figure-bar-row--gift"
                role="listitem"
                aria-label={`${row.label}: gift ${formatWholeUsd(row.amount)} at mark, excluded from AUM`}
              >
                <span className="lp-figure-bar-label" title={`${row.label} · Gift · ${row.title}`}>
                  <Link href={row.href} scroll={false} prefetch={false}>{row.label}</Link>
                  <small className="lp-gift-label">Gift</small>
                </span>
                <span className="lp-figure-bar-track" aria-hidden="true">
                  <span className="lp-figure-bar-amount" title={`${formatWholeUsd(row.amount)} at mark, excluded from AUM`}>{formatCompactUsd(row.amount)}</span>
                </span>
                <span className="lp-figure-bar-value">—</span>
              </div>
            ) : (
              <div
                key={row.id}
                className="lp-figure-bar-row"
                role="listitem"
                aria-label={`${row.label}: ${formatWholeUsd(row.amount)}, ${formatPercent(row.amount / totalCapital)} of AUM`}
              >
                <span className="lp-figure-bar-label" title={row.title ?? (row.detail ? `${row.label} · ${row.detail}` : row.label)}>
                  {row.undeployed ? row.label : <Link href={row.href} scroll={false} prefetch={false}>{row.label}</Link>}
                  {row.detail ? <small>{row.detail}</small> : null}
                </span>
                <span className="lp-figure-bar-track" aria-hidden="true">
                  <span
                    className="lp-figure-bar-fill"
                    style={{ inlineSize: `${Math.min(row.amount / allocationScale, 1) * 80}%` }}
                  />
                  <span className="lp-figure-bar-amount" title={formatWholeUsd(row.amount)}>{formatCompactUsd(row.amount)}</span>
                </span>
                <span className="lp-figure-bar-value">{formatPercent(row.amount / totalCapital)}</span>
              </div>
            ))}
          </div>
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
