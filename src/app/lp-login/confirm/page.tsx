import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/cognition-layout";
import { LpMagicConfirm } from "@/components/lp-magic-confirm";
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
    <main className="lp-login-page">
      <div className="lp-login-terminal">
        <Link href="/" className="lp-login-mark" aria-label="Machine Spirit Capital home">
          <LogoMark />
        </Link>
        <h1 className="sr-only">Investor portal.</h1>
        <LpMagicConfirm tokenHash={tokenHash} type={type} code={code} />
      </div>
    </main>
  );
}
