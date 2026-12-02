import { LP_INVESTMENTS } from "@/data/lp-investments";
import { lpCompanyHref, lpCompanyKey } from "@/lib/lp-company-key";
import { PORTFOLIO, slugify } from "@/lib/portfolio";

export type PortfolioMentionTarget = {
  /** Stable id used to link only the first mention of this company. */
  id: string;
  labels: string[];
  lpHref: string;
  publicHref: string;
};

/**
 * Alternate spellings used in letters and LP records, plus vehicle names.
 * `resolvesTo` is the LP company key (or deployed company for a vehicle).
 */
const EXTRA_ALIASES: { labels: string[]; resolvesTo: string }[] = [
  { labels: ["Budbreak Innovations", "Bud Break Innovations"], resolvesTo: "Budbreak Innovations" },
  { labels: ["Decart.ai", "Decart"], resolvesTo: "Decart.ai" },
  { labels: ["Lance AI", "Lance"], resolvesTo: "Lance AI" },
  { labels: ["Positron AI"], resolvesTo: "Positron" },
  { labels: ["H256", "H256 LLC Series 3"], resolvesTo: "Anduril" },
];

function compact(value: string) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "");
}

const ALIAS_TO_LP_KEY = new Map<string, string>();
for (const alias of EXTRA_ALIASES) {
  const key = alias.resolvesTo;
  ALIAS_TO_LP_KEY.set(alias.resolvesTo.toLocaleLowerCase(), key);
  ALIAS_TO_LP_KEY.set(compact(alias.resolvesTo), key);
  for (const label of alias.labels) {
    ALIAS_TO_LP_KEY.set(label.toLocaleLowerCase(), key);
    ALIAS_TO_LP_KEY.set(compact(label), key);
  }
}

function resolveLpKey(name: string) {
  const aliased = ALIAS_TO_LP_KEY.get(name.toLocaleLowerCase()) ?? ALIAS_TO_LP_KEY.get(compact(name));
  if (aliased) return aliased;

  const lowered = name.toLocaleLowerCase();
  const squeezed = compact(name);
  for (const investment of LP_INVESTMENTS) {
    const key = lpCompanyKey(investment);
    if (key.toLocaleLowerCase() === lowered || compact(key) === squeezed) return key;
    if (investment.company.toLocaleLowerCase() === lowered || compact(investment.company) === squeezed) {
      return key;
    }
  }
  return null;
}

function resolvePortfolioName(name: string) {
  const lowered = name.toLocaleLowerCase();
  const squeezed = compact(name);
  const aliasedKey = ALIAS_TO_LP_KEY.get(lowered) ?? ALIAS_TO_LP_KEY.get(squeezed);
  const candidates = [name, aliasedKey].filter((value): value is string => Boolean(value));
  for (const candidate of candidates) {
    const match = PORTFOLIO.find(
      (company) =>
        company.name.toLocaleLowerCase() === candidate.toLocaleLowerCase() ||
        compact(company.name) === compact(candidate),
    );
    if (match) return match.name;
  }
  const match = PORTFOLIO.find(
    (company) => company.name.toLocaleLowerCase() === lowered || compact(company.name) === squeezed,
  );
  return match?.name ?? null;
}

function register(map: Map<string, { labels: Set<string> }>, name: string) {
  const existing = map.get(name) ?? { labels: new Set<string>() };
  existing.labels.add(name);
  map.set(name, existing);
}

export function buildPortfolioMentionTargets(): PortfolioMentionTarget[] {
  const groups = new Map<string, { labels: Set<string> }>();

  for (const company of PORTFOLIO) {
    const lpKey = resolveLpKey(company.name) ?? company.name;
    register(groups, lpKey);
    groups.get(lpKey)!.labels.add(company.name);
  }

  for (const investment of LP_INVESTMENTS) {
    const key = lpCompanyKey(investment);
    register(groups, key);
    groups.get(key)!.labels.add(investment.company);
    groups.get(key)!.labels.add(key);
  }

  for (const alias of EXTRA_ALIASES) {
    const key = resolveLpKey(alias.resolvesTo) ?? alias.resolvesTo;
    register(groups, key);
    for (const label of alias.labels) groups.get(key)!.labels.add(label);
  }

  return [...groups.entries()].map(([id, group]) => {
    const portfolioName = resolvePortfolioName(id);
    const labels = [...group.labels].sort((left, right) => right.length - left.length || left.localeCompare(right));
    return {
      id,
      labels,
      lpHref: lpCompanyHref(id),
      publicHref: `/companies#${slugify(portfolioName ?? id)}`,
    };
  });
}

const TARGETS = buildPortfolioMentionTargets();
const LABEL_TO_TARGET = new Map<string, PortfolioMentionTarget>();
for (const target of TARGETS) {
  for (const label of target.labels) {
    const existing = LABEL_TO_TARGET.get(label);
    if (existing && existing.id !== target.id) {
      throw new Error(`Duplicate portfolio mention label: ${label}`);
    }
    LABEL_TO_TARGET.set(label, target);
  }
}

const SORTED_LABELS = [...LABEL_TO_TARGET.keys()].sort((left, right) => right.length - left.length);
const MENTION_PATTERN = new RegExp(
  SORTED_LABELS.map((label) => `(?<![A-Za-z0-9])${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`).join("|"),
  "g",
);

export type MentionPart = string | { href: string; text: string };

export function linkPortfolioMentionsInText(
  text: string,
  hrefFor: (target: PortfolioMentionTarget) => string,
  used: Set<string>,
): MentionPart[] {
  const parts: MentionPart[] = [];
  let cursor = 0;
  const matcher = new RegExp(MENTION_PATTERN.source, MENTION_PATTERN.flags);

  for (const match of text.matchAll(matcher)) {
    const label = match[0];
    const index = match.index ?? 0;
    const target = LABEL_TO_TARGET.get(label);
    if (!target || used.has(target.id)) continue;
    if (index > cursor) parts.push(text.slice(cursor, index));
    used.add(target.id);
    parts.push({ href: hrefFor(target), text: label });
    cursor = index + label.length;
  }

  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

export { TARGETS as PORTFOLIO_MENTION_TARGETS };
