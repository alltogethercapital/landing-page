import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { LpMyPosition, myPositionTiles } from "@/components/lp-my-position";
import { LP_VIEW_COOKIE, LpPortalViews, type LpTile, type LpView } from "@/components/lp-portal-views";
import {
  LpPortfolioInsights,
  LpPortfolioPerformance,
} from "@/components/lp-letter-figures";
import { LpPortfolioTable } from "@/components/lp-portfolio-table";
import { LpCompanyDetailView } from "@/components/lp-company-detail";
import { LpCompanyDrawer } from "@/components/lp-company-drawer";
import { getLpCompanyDetail, getLpCompanyDetailForInvestor } from "@/lib/lp-company-detail";
import { LpSectionTabs } from "@/components/lp-section-tabs";
import { LpAllocationDonut } from "@/components/lp-allocation-donut";
import { companySlices, withUndeployed } from "@/lib/lp-allocation";
import { LETTER_ALLOCATION } from "@/data/lp-letter-figures";
import { getLpPortfolio, getLpSnapshot, LP_AUM } from "@/lib/lp-data";
import { getInvestorPosition, getInvestorViewer } from "@/lib/lp-investor";
import { pageTitle } from "@/lib/page-metadata";

type LpPortfolioPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: LpPortfolioPageProps): Promise<Metadata> {
  const params = await searchParams;
  const section = params.section === "performance"
    ? "Performance"
    : params.section === "analysis"
      ? "Insights"
      : "Portfolio";
  return {
    title: pageTitle(section),
    robots: { index: false, follow: false, nocache: true },
  };
}

function currency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function LpPortfolioPage({ searchParams }: LpPortfolioPageProps) {
  const [investments, params] = await Promise.all([getLpPortfolio(), searchParams]);
  const value = (key: string) => typeof params[key] === "string" ? params[key] : undefined;
  if (value("section") === "updates") redirect("/lp");
  if (value("section") === "financials") {
    const statement = value("statement");
    redirect(statement ? `/lp/financials?statement=${encodeURIComponent(statement)}` : "/lp/financials");
  }
  // LPs and admins also get My position; @machinespirit.com staff without a position see Fund only.
  const viewer = await getInvestorViewer();
  const viewAsParam = viewer?.isAdmin ? value("as") : undefined;
  const position = viewer ? await getInvestorPosition(viewAsParam) : null;
  const viewParam = value("view");
  const remembered = (await cookies()).get(LP_VIEW_COOKIE)?.value;
  const view: LpView = !position
    ? "fund"
    : viewParam === "me" || viewParam === "fund"
      ? viewParam
      : remembered === "me" || remembered === "fund"
        ? remembered
        : "me";
  const meBase = viewer?.isAdmin && position ? `/lp?view=me&as=${position.lpId}` : "/lp?view=me";
  const companySlug = value("company");
  const companyDetail = companySlug
    ? view === "me" && position
      ? await getLpCompanyDetailForInvestor(companySlug, position.ownership)
      : await getLpCompanyDetail(companySlug)
    : null;
  const closeParams = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (key !== "company" && typeof raw === "string") closeParams.set(key, raw);
  }
  const closeHref = closeParams.size ? `/lp?${closeParams.toString()}` : "/lp";
  const section = value("section") === "analysis"
    ? "analysis"
    : value("section") === "performance"
      ? "performance"
      : "investments";
  // Gifted positions: $0 cost to the fund, carried at fair value, excluded
  // from AUM. Their value lifts Projected and the Multiple; cost is fund cost.
  const fundInvestments = investments.filter((item) => !item.gift);
  const giftedValue = investments.filter((item) => item.gift).reduce(
    (total, item) => total + item.projection.projectedValue,
    0,
  );
  const investedCost = fundInvestments.reduce((total, item) => total + item.investedCost, 0);
  const pendingAllocation = fundInvestments.reduce(
    (total, item) => total + (item.vehicleAllocation?.pendingAmount ?? 0),
    0,
  );
  const fundProjectedValue = fundInvestments.reduce(
    (total, item) => total + item.projection.projectedValue,
    0,
  );
  const totalProjectedValue = fundProjectedValue + giftedValue;
  // Multiple: what the capital we put to work is worth now. Fund-purchased value
  // over fund cost; gifts ($0 cost) and undeployed capital sit outside it.
  const currentValueMultiple = fundProjectedValue / investedCost;
  // AUM not yet in a position: recorded AUM less SOI fund cost.
  const undeployed = LP_AUM - investedCost;
  const committedUnfunded = fundInvestments
    .filter((item) => item.fundingPending)
    .reduce((total, item) => total + item.investedCost, 0);
  const fundedCost = investedCost - committedUnfunded;
  const fundTiles: LpTile[] = [
    {
      key: "aum",
      tooltipId: "lp-aum-tooltip",
      label: "AUM",
      description: `Capital contributed by LPs, including $175,000 dated November 30 and December 1, 2026 not yet posted to Chase ••2128. = funded ${currency(fundedCost)} + committed, unfunded ${currency(committedUnfunded)} + uncommitted ${currency(undeployed)}. Excludes the $4,145 expense deposits and gifts.`,
      value: LP_AUM,
      format: "usd",
      primary: true,
    },
    {
      key: "projected",
      tooltipId: "lp-nav-tooltip",
      label: "Projected",
      description: `Estimated gross value from latest comparable valuations: fund-purchased ${currency(fundProjectedValue)} + gifted ${currency(giftedValue)} ($0 cost). Positions without one at cost. Gross, not NAV.`,
      value: totalProjectedValue,
      format: "usd",
      primary: true,
    },
    {
      key: "pending",
      tooltipId: "lp-pending-allocation-tooltip",
      label: "Pending",
      description: `${currency(pendingAllocation)} of H256 being finalized between Atoms and Applied Intuition. Held at cost in Projected until deployed. Counted in fund cost.`,
      value: pendingAllocation,
      format: "usd",
    },
    {
      key: "multiple",
      tooltipId: "lp-gross-value-multiple-tooltip",
      label: "Multiple",
      description: `Fund-purchased value ${currency(fundProjectedValue)} ÷ fund cost ${currency(investedCost)}. Gross. Excludes gifts ($0 cost) and ${currency(undeployed)} undeployed.`,
      value: currentValueMultiple,
      format: "x",
    },
  ];
  return (
    <div className="lp-portal-shell">
      <h1 className="sr-only">Portfolio</h1>

      <LpPortalViews
        initial={view}
        fundTiles={fundTiles}
        meTiles={position ? myPositionTiles(position, totalProjectedValue + undeployed, getLpSnapshot().projectionAsOf) : undefined}
        viewAs={viewer?.isAdmin && position ? { lps: viewer.lps, current: position.lpId } : undefined}
        fund={(
          <>
      <LpAllocationDonut
        positionCount={fundInvestments.length}
        views={[
          { key: "company", label: "By company", slices: companySlices(investments, 1, undeployed) },
          {
            key: "sector",
            label: "By sector",
            slices: withUndeployed(LETTER_ALLOCATION.map(({ key, label, amount }) => ({ key, label, amount })), undeployed),
          },
        ]}
      />

      <LpSectionTabs
        initial={section}
        tabs={[
          {
            key: "investments",
            label: "Investments",
            content: <LpPortfolioTable investments={investments} query={value("query")} aum={LP_AUM} />,
          },
          {
            key: "performance",
            label: "Performance",
            content: (
              <div className="lp-portfolio-analysis">
                <LpPortfolioPerformance />
              </div>
            ),
          },
          {
            key: "analysis",
            label: "Insights",
            content: (
              <div className="lp-portfolio-analysis">
                <LpPortfolioInsights />
              </div>
            ),
          },
        ]}
      />

          </>
        )}
        me={position ? (
          <LpMyPosition
            position={position}
            investments={investments}
            undeployed={undeployed}
            section={value("mine") === "contributions" ? "contributions" : "performance"}
            base={meBase}
          />
        ) : undefined}
      />

      <footer className="lp-portal-footer">
        <span>Private and confidential</span>
      </footer>

      {companyDetail ? (
        <LpCompanyDrawer key={companyDetail.slug} closeHref={closeHref} labelledBy="lp-company-detail-title">
          <LpCompanyDetailView detail={companyDetail} headingId="lp-company-detail-title" />
        </LpCompanyDrawer>
      ) : null}
    </div>
  );
}
