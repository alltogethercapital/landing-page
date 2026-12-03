import { LpAllocationDonut } from "@/components/lp-allocation-donut";
import { LpPerformanceTable } from "@/components/lp-letter-figures";
import type { LpTile } from "@/components/lp-portal-views";
import { LpScrollArea } from "@/components/lp-scroll-area";
import { LpSectionTabs } from "@/components/lp-section-tabs";
import { LETTER_ALLOCATION } from "@/data/lp-letter-figures";
import { companySlices, withUndeployed } from "@/lib/lp-allocation";
import type { LpInvestmentDto } from "@/lib/lp-data";
import { formatWholeUsd } from "@/lib/lp-format";
import type { InvestorPosition } from "@/lib/lp-investor";

function date(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * My position tiles, in the same slots as the Fund tiles (AUM, Projected, Pending, Multiple).
 * `grossValue` is everything the fund holds: projected positions plus undeployed capital at par.
 */
export function myPositionTiles(position: InvestorPosition, grossValue: number, marksAsOf: string): LpTile[] {
  const value = grossValue * position.ownership;
  const pending = position.contributions.filter((row) => row.status === "pending").reduce((sum, row) => sum + row.amount, 0);
  return [
    {
      key: "me-contributed",
      tooltipId: "lp-me-contributed-tooltip",
      label: "Contributed",
      description: pending > 0 ? `Includes ${formatWholeUsd(pending)} pending.` : "Capital contributed.",
      value: position.contributed,
      format: "usd",
      primary: true,
    },
    {
      key: "me-value",
      tooltipId: "lp-me-value-tooltip",
      label: "Value",
      description: `Ownership × (projected value + undeployed capital), marks as of ${date(marksAsOf)}. Gross, not NAV.`,
      value,
      format: "usd",
      primary: true,
    },
    { key: "me-ownership", tooltipId: "lp-me-ownership-tooltip", label: "Ownership", description: "Your capital ÷ all LP capital.", value: position.ownership, format: "pct" },
    {
      key: "me-multiple",
      tooltipId: "lp-me-multiple-tooltip",
      label: "Multiple",
      description: "Value ÷ contributed. Gross. Includes undeployed capital and gifts.",
      value: position.contributed > 0 ? value / position.contributed : 0,
      format: "x",
    },
  ];
}

/** My position body: the Fund layout scaled to one LP's look-through share. */
export function LpMyPosition({
  position,
  investments,
  undeployed,
  section,
  base,
}: {
  position: InvestorPosition;
  investments: LpInvestmentDto[];
  undeployed: number;
  section: "performance" | "contributions";
  base: string;
}) {
  const share = position.ownership;
  const positionCount = investments.filter((item) => !item.gift).length;
  return (
    <>
      <h2 className="sr-only">{position.name}</h2>
      <LpAllocationDonut
        idPrefix="lp-me"
        positionCount={positionCount}
        views={[
          { key: "company", label: "By company", slices: companySlices(investments, share, undeployed) },
          {
            key: "sector",
            label: "By sector",
            slices: withUndeployed(LETTER_ALLOCATION.map(({ key, label, amount }) => ({ key, label, amount: amount * share })), undeployed, share),
          },
        ]}
      />
      <LpSectionTabs
        initial={section}
        param="mine"
        idPrefix="lp-me"
        label="My position"
        tabs={[
          {
            key: "performance",
            label: "Performance",
            content: (
              <div className="lp-portfolio-analysis">
                <div className="lp-figure-suite">
                  <LpPerformanceTable share={share} base={base} linkSection="investments" idPrefix="lp-me" />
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
    </>
  );
}
