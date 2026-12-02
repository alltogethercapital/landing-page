"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/cognition-layout";

type NavKey = "portfolio" | "financials" | "updates";

function keyFor(pathname: string): NavKey {
  if (pathname.startsWith("/lp/updates")) return "updates";
  if (pathname.startsWith("/lp/financials")) return "financials";
  return "portfolio";
}

export function LpPortalNav() {
  const pathname = usePathname();
  // Optimistic: the clicked tab turns active on the click itself, not after the server
  // answers. It clears as soon as the route (or its loading shell) commits.
  const [tapped, setTapped] = useState<{ from: string; key: NavKey } | null>(null);
  const current = tapped && tapped.from === pathname ? tapped.key : keyFor(pathname);
  const tap = (key: NavKey) => () => setTapped({ from: pathname, key });
  const link = (key: NavKey) => ({
    onClick: tap(key),
    "aria-current": current === key ? ("page" as const) : undefined,
    className: current === key ? "is-active" : undefined,
  });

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
        <Link href="/lp" {...link("portfolio")}>Portfolio</Link>
        <Link href="/lp/financials" {...link("financials")}>Financials</Link>
        <Link href="/lp/updates" aria-label="Investor Updates" {...link("updates")}>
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
