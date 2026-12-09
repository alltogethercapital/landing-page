import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { SiteNav } from "@/components/site-nav";
import { hasValidLpSession } from "@/lib/lp-auth";

export default async function LpLayout({ children }: { children: ReactNode }) {
  if (!(await hasValidLpSession())) redirect("/lp-login");

  return (
    <main className="lp-portal-page min-h-screen">
      <SiteNav portalSignedIn />
      {children}
    </main>
  );
}
