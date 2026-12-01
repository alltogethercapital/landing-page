import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LpLoginForm } from "@/components/lp-login-form";
import { LpLoginShell } from "@/components/lp-login-shell";
import { hasValidLpSession } from "@/lib/lp-auth";
import { pageTitle } from "@/lib/page-metadata";

export const metadata: Metadata = {
  title: pageTitle("LP Login"),
  description: "Secure limited partner access for Machine Spirit Capital.",
  robots: { index: false, follow: false, nocache: true },
};

export default async function LpLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; method?: string; sent?: string }>;
}) {
  const { error, sent } = await searchParams;
  if (await hasValidLpSession()) redirect("/lp");

  return (
    <LpLoginShell>
      <LpLoginForm error={error} sent={sent === "1"} />
    </LpLoginShell>
  );
}
