"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/cognition-layout";

export function LpPortalNav() {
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
        <Link href="/lp" aria-current={isPortfolio ? "page" : undefined} className={isPortfolio ? "is-active" : undefined}>Portfolio</Link>
        <Link href="/lp/financials" aria-current={isFinancials ? "page" : undefined} className={isFinancials ? "is-active" : undefined}>Financials</Link>
        <Link href="/lp/updates" aria-label="Investor Updates" aria-current={isUpdate ? "page" : undefined} className={isUpdate ? "is-active" : undefined}>
          <span className="lp-nav-long" aria-hidden="true">Investor Updates</span>
          <span className="lp-nav-short" aria-hidden="true">Updates</span>
        </Link>
      </nav>
      <form action="/api/lp/logout" method="post">
        <button type="submit">Sign out</button>
      </form>
    </aside>
  );
}
