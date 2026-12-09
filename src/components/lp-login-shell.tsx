import type { ReactNode } from "react";
import { CognitionPage } from "@/components/cognition-layout";
import { SiteNav } from "@/components/site-nav";

/** The sign-in page sits inside the normal site layout: shared sidebar on desktop, shared header and drawer on mobile. */
export function LpLoginShell({ children }: { children: ReactNode }) {
  return (
    <CognitionPage className="lp-login-page">
      <SiteNav />
      <div className="lp-login-terminal">
        <h1 className="sr-only">Investor portal.</h1>
        {children}
      </div>
    </CognitionPage>
  );
}
