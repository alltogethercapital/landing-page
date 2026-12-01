import type { Metadata } from "next";
import { CognitionPage, CognitionSection } from "@/components/cognition-layout";
import { LpMagicConfirm } from "@/components/lp-magic-confirm";
import { SiteNav } from "@/components/site-nav";
import { pageTitle } from "@/lib/page-metadata";

export const metadata: Metadata = {
  title: pageTitle("LP Login"),
  robots: { index: false, follow: false, nocache: true },
  referrer: "same-origin",
};

export default async function LpMagicConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; code?: string }>;
}) {
  const { token_hash: tokenHash, type, code } = await searchParams;
  return (
    <CognitionPage className="lp-login-page">
      <SiteNav />
      <CognitionSection title="Investor portal." hideTitle className="lp-login-section">
        <LpMagicConfirm tokenHash={tokenHash} type={type} code={code} />
      </CognitionSection>
    </CognitionPage>
  );
}
