import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoMark } from "@/components/cognition-layout";
import { LpLoginForm } from "@/components/lp-login-form";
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
    <main className="lp-login-page">
      <div className="lp-login-terminal">
        <Link href="/" className="lp-login-mark" aria-label="Machine Spirit Capital home">
          <LogoMark />
        </Link>
        <h1 className="sr-only">Investor portal.</h1>
        <LpLoginForm error={error} sent={sent === "1"} />
      </div>
    </main>
  );
}
