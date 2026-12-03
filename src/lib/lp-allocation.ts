import type { LpAllocationSlice } from "@/components/lp-allocation-donut";
import type { LpInvestmentDto } from "@/lib/lp-data";

const TOP_COMPANY_SLICES = 8;

/** AUM not yet in a position, as the last slice so every view adds up to AUM. */
export function withUndeployed(slices: LpAllocationSlice[], undeployed: number, share = 1): LpAllocationSlice[] {
  return undeployed > 0.005
    ? [...slices, { key: "undeployed", label: "Undeployed", amount: undeployed * share }]
    : slices;
}

// Invested cost by company. H256 looks through to the amount deployed to Anduril
// and the balance still being finalized, matching the Investments table.
// Pass `undeployed` (AUM less fund cost) to close the allocation to AUM.
export function companySlices(investments: LpInvestmentDto[], share = 1, undeployed = 0): LpAllocationSlice[] {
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
  return withUndeployed(top, undeployed, share);
}
