import type { LpAllocationSlice } from "@/components/lp-allocation-donut";
import type { LpInvestmentDto } from "@/lib/lp-data";

const TOP_COMPANY_SLICES = 8;

// Invested cost by company. H256 looks through to the amount deployed to Anduril
// and the balance still being finalized, matching the Investments table.
export function companySlices(investments: LpInvestmentDto[], share = 1): LpAllocationSlice[] {
  const totals = new Map<string, number>();
  const add = (label: string, amount: number) => totals.set(label, (totals.get(label) ?? 0) + amount * share);
  for (const investment of investments) {
    if (investment.gift) continue;
    const allocation = investment.vehicleAllocation;
    if (allocation) {
      add(allocation.deployedCompany, allocation.deployedAmount);
      add("Finalizing allocation", allocation.pendingAmount);
    } else {
      add(investment.company, investment.investedCost);
    }
  }
  const sorted = [...totals.entries()].sort((left, right) => right[1] - left[1]);
  const top = sorted.slice(0, TOP_COMPANY_SLICES).map(([label, amount]) => ({ key: label, label, amount }));
  const rest = sorted.slice(TOP_COMPANY_SLICES);
  if (rest.length > 0) {
    top.push({
      key: "other",
      label: `Other (${rest.length})`,
      amount: rest.reduce((sum, [, amount]) => sum + amount, 0),
    });
  }
  return top;
}
