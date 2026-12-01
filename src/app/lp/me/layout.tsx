import type { ReactNode } from "react";
import { LpPortalNav } from "@/components/lp-portal-nav";
import { requireInvestorPosition } from "@/lib/lp-investor";

export default async function LpInvestorLayout({ children }: { children: ReactNode }) {
  await requireInvestorPosition();
  return (
    <main className="lp-portal-page min-h-screen">
      <LpPortalNav investor />
      {children}
    </main>
  );
}
