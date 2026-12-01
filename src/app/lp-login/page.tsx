import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CognitionPage, CognitionSection } from "@/components/cognition-layout";
import { LpLoginForm } from "@/components/lp-login-form";
import { SiteNav } from "@/components/site-nav";
import { hasValidLpSession } from "@/lib/lp-auth";
import { getInvestorPosition } from "@/lib/lp-investor";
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
  const { error, method, sent } = await searchParams;
  const isEmail = method === "email";
  if (!isEmail && (await hasValidLpSession())) redirect("/lp");
  if (isEmail && (await getInvestorPosition())) redirect("/lp/me");

  return (
    <CognitionPage className="lp-login-page">
      <SiteNav />
      <CognitionSection
        title="Investor portal."
        hideTitle
        className="lp-login-section"
      >
        <LpLoginForm error={error} method={isEmail ? "email" : "password"} sent={sent === "1"} />
      </CognitionSection>
    </CognitionPage>
  );
}
