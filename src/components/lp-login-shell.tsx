import type { ReactNode } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/cognition-layout";

export function LpLoginShell({ children }: { children: ReactNode }) {
  return (
    <main className="lp-login-page">
      <Link href="/" className="lp-login-back">
        ← Back
      </Link>
      <div className="lp-login-terminal">
        <Link href="/" className="lp-login-mark" aria-label="Machine Spirit Capital home">
          <LogoMark />
        </Link>
        <h1 className="sr-only">Investor portal.</h1>
        {children}
      </div>
    </main>
  );
}
