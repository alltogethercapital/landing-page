import "server-only";

import { cache } from "react";
import { LP_COMPANY_UPDATES, type LpCompanyUpdate } from "@/data/lp-company-updates";
import {
  LP_CAPITAL_CONTRIBUTED,
  LP_INVESTMENTS,
  LP_PROJECTED_VALUATION_MARKS,
  LP_PROJECTION_AS_OF,
  LP_PENDING_REVIEW_CHRONOLOGIES,
  LP_REFUNDED_CHRONOLOGIES,
  LP_SNAPSHOT,
} from "@/data/lp-investments";
import {
  formatLpRound,
  formatLpValuation,
  getLpInvestmentLanguage,
} from "@/lib/lp-investment-language";
import { PORTFOLIO } from "@/lib/portfolio";
import { requireLpSession } from "@/lib/lp-auth";
import { projectedPositionValue } from "@/lib/lp-projection";

export type LpInvestmentProjectionDto = {
  projectedValue: number;
  grossMultiple: number;
  distributions: number;
  latestCompanyValuation: string;
  valuationAsOf: string;
  source: string;
  sourceUrl?: string;
  basis: "approved" | "comparable" | "assumption" | "cost";
};

export type LpInvestmentDto = Omit<
  (typeof LP_INVESTMENTS)[number],
  | "driveFolderId"
  | "entryValuation"
  | "instrument"
  | "platform"
  | "round"
  | "vehicleAllocation"
> & {
  investmentAccess: string;
  ownershipType: string;
  companyUpdate: LpCompanyUpdate;
  projection: LpInvestmentProjectionDto;
  round: string;
  valuationWhenInvested: string;
  vehicleAllocation?: NonNullable<(typeof LP_INVESTMENTS)[number]["vehicleAllocation"]> & {
    deployedAmount: number;
    balanceAmount: number;
  };
};

const publicPortfolio = new Map(
  PORTFOLIO.map((company) => [company.name.toLocaleLowerCase(), company]),
);
const publicPortfolioAliases = new Map([
  ["budbreak innovations", "bud break innovations"],
  ["decart.ai", "decart"],
  ["lance ai", "lance"],
]);
const investmentsWithoutCompanyWebsite = new Set(["09-h256-series-3"]);

function assertLpData() {
  const ids = new Set<string>();
  const chronologies = new Set<number>();
  let investedCostTotal = 0;
  let giftedCostTotal = 0;

  for (const investment of LP_INVESTMENTS) {
    const companyUpdate = LP_COMPANY_UPDATES[investment.company];
    if (!companyUpdate?.summary || !companyUpdate.sourceUrl.startsWith("https://")) {
      throw new Error(`Missing company review: ${investment.company}`);
    }
    if (ids.has(investment.id)) throw new Error(`Duplicate LP investment id: ${investment.id}`);
    if (chronologies.has(investment.chronology)) {
      throw new Error(`Duplicate LP chronology: ${investment.chronology}`);
    }
    if (investment.investedCost <= 0) throw new Error(`Invalid invested cost: ${investment.id}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(investment.investmentDate)) {
      throw new Error(`Invalid investment date: ${investment.id}`);
    }
    if (!/^\/logos\/svg\/[\w-]+\.svg$/.test(investment.logo)) {
      throw new Error(`Invalid local logo path (must be an SVG): ${investment.id}`);
    }
    if (!investmentsWithoutCompanyWebsite.has(investment.id) && !getCompanyContext(investment.company)?.website) {
      throw new Error(`Missing LP company website: ${investment.id}`);
    }
    if (investment.performance) {
      const mark = investment.performance;
      if (mark.currentValue < 0 || mark.distributions < 0) {
        throw new Error(`Invalid performance value: ${investment.id}`);
      }
      if (!mark.asOf || !mark.method || !mark.source || !mark.approvedBy || !mark.approvedAt) {
        throw new Error(`Incomplete performance approval: ${investment.id}`);
      }
    }
    if (investment.vehicleAllocation) {
      const allocation = investment.vehicleAllocation;
      if (
        allocation.deployedShare <= 0 ||
        allocation.awaitingShare <= 0 ||
        Math.abs(allocation.deployedShare + allocation.awaitingShare - 1) > Number.EPSILON ||
        !/^\d{4}-\d{2}-\d{2}$/.test(allocation.asOf) ||
        !allocation.deployedCompany ||
        !allocation.deployedRound ||
        allocation.deployedEntryValuationAmount <= 0
      ) {
        throw new Error(`Invalid vehicle allocation: ${investment.id}`);
      }
    }
    if (investment.instrument === "SPV" && !investment.securityAllocation) {
      throw new Error(`Missing underlying security allocation: ${investment.id}`);
    }
    if (investment.securityAllocation) {
      const allocatedShare = investment.securityAllocation.reduce((sum, item) => {
        if (item.share <= 0 || item.share > 1) {
          throw new Error(`Invalid security allocation: ${investment.id}`);
        }
        return sum + item.share;
      }, 0);
      const expectedShare = investment.vehicleAllocation
        ? investment.vehicleAllocation.deployedShare
        : 1;
      if (Math.abs(allocatedShare - expectedShare) > Number.EPSILON) {
        throw new Error(`Security allocation share mismatch: ${investment.id}`);
      }
    }
    ids.add(investment.id);
    chronologies.add(investment.chronology);
    investedCostTotal += investment.investedCost;
    if (investment.gift) giftedCostTotal += investment.investedCost;
  }

  for (const [id, mark] of Object.entries(LP_PROJECTED_VALUATION_MARKS)) {
    if (!ids.has(id)) throw new Error(`Projection mark has no LP investment: ${id}`);
    if (mark.entryValuationAmount <= 0 || mark.latestValuationAmount <= 0) {
      throw new Error(`Invalid projected valuation mark: ${id}`);
    }
    const investment = LP_INVESTMENTS.find((record) => record.id === id)!;
    if (mark.costBasisAmount !== undefined && (
      mark.costBasisAmount <= 0 || mark.costBasisAmount > investment.investedCost
    )) {
      throw new Error(`Invalid projected valuation cost basis: ${id}`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(mark.asOf) || !mark.latestValuation || !mark.source) {
      throw new Error(`Incomplete projected valuation mark: ${id}`);
    }
  }

  if (LP_INVESTMENTS.length !== LP_SNAPSHOT.recordCount) {
    throw new Error(
      `LP snapshot count mismatch: expected ${LP_SNAPSHOT.recordCount}, received ${LP_INVESTMENTS.length}`,
    );
  }
  const maxChronology = LP_SNAPSHOT.recordCount + LP_REFUNDED_CHRONOLOGIES.length + LP_PENDING_REVIEW_CHRONOLOGIES.length;
  for (let chronology = 1; chronology <= maxChronology; chronology += 1) {
    const refunded = LP_REFUNDED_CHRONOLOGIES.includes(chronology);
    const pendingReview = LP_PENDING_REVIEW_CHRONOLOGIES.includes(chronology);
    if ((refunded || pendingReview) && chronologies.has(chronology)) {
      throw new Error(`Excluded LP chronology is listed as held: ${chronology}`);
    }
    if (!refunded && !pendingReview && !chronologies.has(chronology)) throw new Error(`Missing LP chronology: ${chronology}`);
  }
  if (Math.round(investedCostTotal * 100) !== Math.round(LP_SNAPSHOT.investedCostTotal * 100)) {
    throw new Error(
      `LP snapshot cost mismatch: expected ${LP_SNAPSHOT.investedCostTotal}, received ${investedCostTotal}`,
    );
  }
  if (Math.round(giftedCostTotal * 100) !== Math.round(LP_SNAPSHOT.giftedCostTotal * 100)) {
    throw new Error(`LP gifted cost mismatch: expected ${LP_SNAPSHOT.giftedCostTotal}, received ${giftedCostTotal}`);
  }
  if (Math.round((investedCostTotal - giftedCostTotal) * 100) !== Math.round(LP_SNAPSHOT.fundCostTotal * 100)) {
    throw new Error(`LP fund cost mismatch: expected ${LP_SNAPSHOT.fundCostTotal}`);
  }
  if (LP_CAPITAL_CONTRIBUTED !== LP_SNAPSHOT.capitalContributed) {
    throw new Error(`LP capital contributed mismatch: expected ${LP_SNAPSHOT.capitalContributed}, received ${LP_CAPITAL_CONTRIBUTED}`);
  }
}

assertLpData();

export const LP_AUM = LP_CAPITAL_CONTRIBUTED;

function toDto(investment: (typeof LP_INVESTMENTS)[number]): LpInvestmentDto {
  const {
    driveFolderId: _privateDriveFolderId,
    entryValuation,
    instrument,
    platform,
    round,
    ...safeInvestment
  } = investment;
  const language = getLpInvestmentLanguage(platform, instrument);
  const mark = LP_PROJECTED_VALUATION_MARKS[investment.id];
  const approvedPerformance = investment.performance;
  const projectedValue = projectedPositionValue(investment.investedCost, mark, approvedPerformance);
  const projection: LpInvestmentProjectionDto = {
    projectedValue,
    grossMultiple: projectedValue / investment.investedCost,
    distributions: approvedPerformance?.distributions ?? 0,
    latestCompanyValuation: formatLpValuation(mark?.latestValuation ?? entryValuation),
    valuationAsOf: approvedPerformance?.asOf ?? mark?.asOf ?? investment.investmentDate,
    source: approvedPerformance?.source
      ?? (mark?.scope ? `${mark.source}; ${mark.scope}` : mark?.source)
      ?? "Recorded investment terms",
    sourceUrl: mark?.sourceUrl,
    basis: approvedPerformance ? "approved" : mark ? (mark.basis ?? "comparable") : "cost",
  };
  const deployedAmount = investment.vehicleAllocation
    ? investment.investedCost * investment.vehicleAllocation.deployedShare
    : undefined;
  const vehicleAllocation = investment.vehicleAllocation && deployedAmount !== undefined
    ? {
        ...investment.vehicleAllocation,
        deployedAmount,
        balanceAmount: investment.investedCost - deployedAmount,
      }
    : undefined;
  void _privateDriveFolderId;
  return {
    ...safeInvestment,
    companyUpdate: LP_COMPANY_UPDATES[investment.company],
    vehicleAllocation,
    ...language,
    projection,
    round: formatLpRound(round),
    valuationWhenInvested: formatLpValuation(entryValuation),
  };
}
/** No GP-session check: callers must already hold a verified LP session (per-LP view). */
export const getLpPortfolioForInvestor = cache(async () => LP_INVESTMENTS.map(toDto));

export const getLpPortfolio = cache(async () => {
  await requireLpSession();
  return LP_INVESTMENTS.map(toDto);
});

export const getLpInvestment = cache(async (id: string) => {
  await requireLpSession();
  const investment = LP_INVESTMENTS.find((record) => record.id === id);
  return investment ? toDto(investment) : null;
});

export function getCompanyContext(name: string) {
  const requestedName = name.toLocaleLowerCase();
  const portfolioName = publicPortfolioAliases.get(requestedName) || requestedName;
  const company = publicPortfolio.get(portfolioName);
  const website = company?.href;
  if (!company) return null;
  return {
    sectors: company?.sectors || [],
    website,
    description: company?.blurb,
    logo: company?.logo,
  };
}

export function getLpSnapshot() {
  const { sourceId: _privateSourceId, ...safeSnapshot } = LP_SNAPSHOT;
  void _privateSourceId;
  return { ...safeSnapshot, projectionAsOf: LP_PROJECTION_AS_OF };
}
