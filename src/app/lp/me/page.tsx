import type { Metadata } from "next";
import { LpAllocationDonut } from "@/components/lp-allocation-donut";
import { LpCompanyDetailView } from "@/components/lp-company-detail";
import { LpCompanyDrawer } from "@/components/lp-company-drawer";
import { LpPerformanceTable } from "@/components/lp-letter-figures";
import { LpMetricLabel } from "@/components/lp-metric-label";
import { LpScrollArea } from "@/components/lp-scroll-area";
import { LpSectionTabs } from "@/components/lp-section-tabs";
import { LETTER_ALLOCATION } from "@/data/lp-letter-figures";
import { companySlices } from "@/lib/lp-allocation";
import { getLpCompanyDetailForInvestor } from "@/lib/lp-company-detail";
import { getLpPortfolioForInvestor, getLpSnapshot } from "@/lib/lp-data";
import { formatWholeUsd } from "@/lib/lp-format";
import { requireInvestorPosition } from "@/lib/lp-investor";
import { pageTitle } from "@/lib/page-metadata";

export const metadata: Metadata = {
  title: pageTitle("Portfolio"),
  robots: { index: false, follow: false, nocache: true },
};
export const dynamic = "force-dynamic";

function date(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

type LpInvestorPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LpInvestorPage({ searchParams }: LpInvestorPageProps) {
  const [position, investments, params] = await Promise.all([
    requireInvestorPosition(),
    getLpPortfolioForInvestor(),
    searchParams,
  ]);
  const share = position.ownership;
  const section = params.section === "contributions" ? "contributions" : "performance";
  const companySlug = typeof params.company === "string" ? params.company : undefined;
  const companyDetail = companySlug ? await getLpCompanyDetailForInvestor(companySlug, share) : null;
  const closeHref = section === "performance" ? "/lp/me" : `/lp/me?section=${section}`;
  const fundInvestments = investments.filter((item) => !item.gift);
  const grossValue = investments.reduce((sum, item) => sum + item.projection.projectedValue, 0);
  const value = grossValue * share;
  const multiple = position.contributed > 0 ? value / position.contributed : 0;
  const asOf = date(getLpSnapshot().projectionAsOf);
  const pending = position.contributions.filter((row) => row.status === "pending").reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="lp-portal-shell">
      <h1 className="sr-only">{position.name}</h1>

      <dl className="lp-summary-grid lp-summary-grid--four" aria-label="Your position">
        <div className="lp-summary-metric--primary">
          <dt>
            <LpMetricLabel
              label="Contributed"
              tooltipId="lp-me-contributed-tooltip"
              description={pending > 0 ? `Includes ${formatWholeUsd(pending)} pending.` : "Capital contributed."}
            />
          </dt>
          <dd>{formatWholeUsd(position.contributed)}</dd>
        </div>
        <div className="lp-summary-metric--primary">
          <dt>
            <LpMetricLabel label="Value" tooltipId="lp-me-value-tooltip" description={`Ownership × projected fund value, marks as of ${asOf}. Gross, not NAV.`} />
          </dt>
          <dd>{formatWholeUsd(value)}</dd>
        </div>
        <div>
          <dt>
            <LpMetricLabel label="Ownership" tooltipId="lp-me-ownership-tooltip" description="Your capital ÷ all LP capital." />
          </dt>
          <dd>{(share * 100).toFixed(2)}%</dd>
        </div>
        <div>
          <dt>
            <LpMetricLabel label="Multiple" tooltipId="lp-me-multiple-tooltip" description="Value ÷ contributed. Gross." />
          </dt>
          <dd className={multiple > 1.00005 ? "is-gain" : undefined}>{multiple.toFixed(2)}×</dd>
        </div>
      </dl>

      <LpAllocationDonut
        positionCount={fundInvestments.length}
        views={[
          { key: "company", label: "By company", slices: companySlices(investments, share) },
          {
            key: "sector",
            label: "By sector",
            slices: LETTER_ALLOCATION.map(({ key, label, amount }) => ({ key, label, amount: amount * share })),
          },
        ]}
      />

      <LpSectionTabs
        initial={section}
        label="Your portfolio"
        tabs={[
          {
            key: "performance",
            label: "Performance",
            content: (
              <div className="lp-portfolio-analysis">
                <div className="lp-figure-suite">
                  <LpPerformanceTable share={share} base="/lp/me" />
                </div>
              </div>
            ),
          },
          {
            key: "contributions",
            label: "Contributions",
            content: (
              <div className="lp-portfolio-analysis">
                <div className="lp-figure-suite">
                  <section className="lp-figure-section lp-figure-section--standalone" aria-label="Contributions">
                    <LpScrollArea className="lp-figure-table-wrap">
                      <table className="lp-figure-table lp-figure-table--contrib msc-table">
                        <thead>
                          <tr>
                            <th scope="col">Date</th>
                            <th scope="col" className="is-number">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {position.contributions.map((row) => (
                            <tr key={row.id}>
                              <th scope="row">
                                <strong>{date(row.contributedOn)}</strong>
                                {row.status === "pending" ? <small className="lp-gift-label">Pending</small> : null}
                              </th>
                              <td className="is-number">{formatWholeUsd(row.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="lp-performance-total-row">
                            <th scope="row">Total</th>
                            <td className="is-number">{formatWholeUsd(position.contributed)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </LpScrollArea>
                  </section>
                </div>
              </div>
            ),
          },
        ]}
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
