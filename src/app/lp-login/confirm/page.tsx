import type { Metadata } from "next";
import { LpLoginShell } from "@/components/lp-login-shell";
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
    <LpLoginShell>
      <LpMagicConfirm tokenHash={tokenHash} type={type} code={code} />
    </LpLoginShell>
  );
}
