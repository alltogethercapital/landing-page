"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/cognition-layout";

export function LpPortalNav({ investor = false }: { investor?: boolean } = {}) {
  const pathname = usePathname();
  const isUpdate = pathname.startsWith("/lp/updates");
  const isFinancials = pathname.startsWith("/lp/financials");
  const isPortfolio = !isUpdate && !isFinancials;

  return (
    <aside className="lp-portal-nav" aria-label="Investor portal navigation">
      <Link
        href="/"
        aria-label="Machine Spirit Capital home"
        className="lp-portal-nav-logo"
      >
        <LogoMark />
      </Link>
      <nav aria-label="Investor portal">
        {investor ? (
          <Link href="/lp/me" aria-current="page" className="is-active">Portfolio</Link>
        ) : (<>
        <Link href="/lp" aria-current={isPortfolio ? "page" : undefined} className={isPortfolio ? "is-active" : undefined}>Portfolio</Link>
        <Link href="/lp/financials" aria-current={isFinancials ? "page" : undefined} className={isFinancials ? "is-active" : undefined}>Financials</Link>
        <Link href="/lp/updates" aria-current={isUpdate ? "page" : undefined} className={isUpdate ? "is-active" : undefined}>Investor Updates</Link>
        </>)}
      </nav>
      <form action={investor ? "/api/lp/me/logout" : "/api/lp/logout"} method="post">
        <button type="submit">Sign out</button>
      </form>
    </aside>
  );
}
