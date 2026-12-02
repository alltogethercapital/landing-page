import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { isMachineSpiritEmail } from "@/lib/lp-email";
import { createInvestorClient } from "@/lib/supabase/server";

export type InvestorContribution = {
  id: string;
  contributedOn: string;
  amount: number;
  status: "posted" | "pending";
};

export type InvestorPosition = {
  lpId: string;
  name: string;
  contributed: number;
  ownership: number;
  contributions: InvestorContribution[];
};

export type InvestorViewer = {
  email: string;
  isAdmin: boolean;
  /** Exact @machinespirit.com address. Staff see Fund only unless they are also an LP or admin. */
  isStaff: boolean;
  /** Admins only: every LP for the view-as switcher. */
  lps: { id: string; name: string }[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RpcRow<T> = { data: T | null; error: unknown };
type PositionRow = { lp_id: string; name: string; contributed: string; ownership: string };
type ContributionRow = { id: string; contributed_on: string; amount: string; status: string };

function toPosition(position: PositionRow, contributions: ContributionRow[]): InvestorPosition {
  return {
    lpId: position.lp_id,
    name: position.name,
    contributed: Number(position.contributed),
    ownership: Number(position.ownership),
    contributions: contributions.map((row) => ({
      id: row.id,
      contributedOn: row.contributed_on,
      amount: Number(row.amount),
      status: row.status as "posted" | "pending",
    })),
  };
}

/**
 * One round trip per request. The session email comes from the verified JWT claims
 * (checked locally, no auth-server call; the proxy already refreshed the session),
 * and the four portal RPCs run in parallel. For a normal LP that is everything the
 * portal needs. Only an admin picking someone to view as needs a second call.
 * Cached per request only, so nothing is ever shared between users.
 */
const loadInvestorBase = cache(async () => {
  const supabase = await createInvestorClient();
  if (!supabase) return null;
  const { data: claims } = await supabase.auth.getClaims();
  const email = typeof claims?.claims?.email === "string" ? claims.claims.email.trim() : "";
  if (!email) return null;
  const [admin, list, position, contributions] = await Promise.all([
    supabase.rpc("am_i_admin") as unknown as PromiseLike<RpcRow<boolean>>,
    supabase.rpc("admin_lp_list") as unknown as PromiseLike<RpcRow<{ id: string; name: string }[]>>,
    supabase.rpc("my_lp_position", {}).maybeSingle<PositionRow>() as unknown as PromiseLike<RpcRow<PositionRow>>,
    supabase.rpc("lp_contributions", {}) as unknown as PromiseLike<RpcRow<ContributionRow[]>>,
  ]);
  const isAdmin = admin.data === true;
  const viewer: InvestorViewer = {
    email,
    isAdmin,
    isStaff: isMachineSpiritEmail(email),
    lps: isAdmin ? (list.data ?? []) : [],
  };
  const own = !isAdmin && !position.error && position.data && !contributions.error
    ? toPosition(position.data, contributions.data ?? [])
    : null;
  return { supabase, viewer, own };
});

/** Signed-in viewer: admin status and switcher list come from the database, never the client. */
export const getInvestorViewer = cache(async (): Promise<InvestorViewer | null> => {
  return (await loadInvestorBase())?.viewer ?? null;
});

/**
 * The LP rows to render. Normal LPs always get their own (view_as is ignored and
 * never sent). Admins pass view_as; the SQL functions refuse it for anyone else.
 */
export const getInvestorPosition = cache(async (viewAs?: string): Promise<InvestorPosition | null> => {
  const base = await loadInvestorBase();
  if (!base) return null;
  const { supabase, viewer, own } = base;
  if (!viewer.isAdmin) return own;
  const target = viewAs && UUID.test(viewAs) && viewer.lps.some((lp) => lp.id === viewAs) ? viewAs : viewer.lps[0]?.id;
  if (!target) return null;
  const args = { view_as: target };

  const [position, contributions] = await Promise.all([
    supabase.rpc("my_lp_position", args).maybeSingle<PositionRow>(),
    supabase.rpc("lp_contributions", args),
  ]);
  if (position.error || !position.data || contributions.error) return null;
  return toPosition(position.data, (contributions.data ?? []) as ContributionRow[]);
});

export const requireInvestorViewer = cache(async () => {
  const viewer = await getInvestorViewer();
  if (!viewer) redirect("/lp-login");
  return viewer;
});

export const requireInvestorPosition = cache(async (viewAs?: string) => {
  const position = await getInvestorPosition(viewAs);
  if (!position) redirect("/lp-login");
  return position;
});
