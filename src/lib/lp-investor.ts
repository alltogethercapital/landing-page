import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { createInvestorClient } from "@/lib/supabase/server";

export type InvestorContribution = {
  id: string;
  contributedOn: string;
  amount: number;
  status: "posted" | "pending";
};

export type InvestorPosition = {
  name: string;
  contributed: number;
  ownership: number;
  contributions: InvestorContribution[];
};

/** The signed-in LP's own rows (RLS-scoped), or null when not an LP. */
export const getInvestorPosition = cache(async (): Promise<InvestorPosition | null> => {
  const supabase = await createInvestorClient();
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const [position, contributions] = await Promise.all([
    supabase.rpc("my_lp_position").maybeSingle<{ name: string; contributed: string; ownership: string }>(),
    supabase
      .from("capital_contributions")
      .select("id, contributed_on, amount, status")
      .eq("kind", "capital")
      .order("contributed_on", { ascending: false }),
  ]);
  if (position.error || !position.data || contributions.error) return null;

  return {
    name: position.data.name,
    contributed: Number(position.data.contributed),
    ownership: Number(position.data.ownership),
    contributions: (contributions.data ?? []).map((row) => ({
      id: row.id as string,
      contributedOn: row.contributed_on as string,
      amount: Number(row.amount),
      status: row.status as "posted" | "pending",
    })),
  };
});

export const requireInvestorPosition = cache(async () => {
  const position = await getInvestorPosition();
  if (!position) redirect("/lp-login?method=email");
  return position;
});
