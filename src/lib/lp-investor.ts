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

/** Signed-in viewer: admin status and switcher list come from the database, never the client. */
export const getInvestorViewer = cache(async (): Promise<InvestorViewer | null> => {
  const supabase = await createInvestorClient();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  const email = auth.user?.email?.trim() ?? "";
  if (!email) return null;
  const isStaff = isMachineSpiritEmail(email);
  const { data: isAdmin } = await supabase.rpc("am_i_admin");
  if (isAdmin !== true) return { email, isAdmin: false, isStaff, lps: [] };
  const { data: lps } = await supabase.rpc("admin_lp_list");
  return { email, isAdmin: true, isStaff, lps: (lps ?? []) as { id: string; name: string }[] };
});

/**
 * The LP rows to render. Normal LPs always get their own (view_as is ignored and
 * never sent). Admins pass view_as; the SQL functions refuse it for anyone else.
 */
export const getInvestorPosition = cache(async (viewAs?: string): Promise<InvestorPosition | null> => {
  const viewer = await getInvestorViewer();
  if (!viewer) return null;
  const supabase = await createInvestorClient();
  if (!supabase) return null;
  const target = viewer.isAdmin
    ? (viewAs && UUID.test(viewAs) && viewer.lps.some((lp) => lp.id === viewAs) ? viewAs : viewer.lps[0]?.id)
    : undefined;
  if (viewer.isAdmin && !target) return null;
  const args = target ? { view_as: target } : {};

  const [position, contributions] = await Promise.all([
    supabase.rpc("my_lp_position", args).maybeSingle<{ lp_id: string; name: string; contributed: string; ownership: string }>(),
    supabase.rpc("lp_contributions", args),
  ]);
  if (position.error || !position.data || contributions.error) return null;

  return {
    lpId: position.data.lp_id,
    name: position.data.name,
    contributed: Number(position.data.contributed),
    ownership: Number(position.data.ownership),
    contributions: ((contributions.data ?? []) as { id: string; contributed_on: string; amount: string; status: string }[]).map((row) => ({
      id: row.id,
      contributedOn: row.contributed_on,
      amount: Number(row.amount),
      status: row.status as "posted" | "pending",
    })),
  };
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
