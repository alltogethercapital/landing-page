"use client";

import { useState } from "react";
import { LpPortalViews, type LpTile } from "@/components/lp-portal-views";

const LPS = [
  { id: "11111111-1111-4000-8000-000000000001", name: "Galactic Imperium LLC" },
  { id: "11111111-1111-4000-8000-000000000002", name: "Hisham El-Husseini" },
  { id: "11111111-1111-4000-8000-000000000003", name: "Bogdan Andriychenko" },
  { id: "11111111-1111-4000-8000-000000000004", name: "El-Husseini Living Trust" },
  { id: "11111111-1111-4000-8000-000000000005", name: "Paul R Neir" },
  { id: "11111111-1111-4000-8000-000000000006", name: "Siddhant Kasat" },
];

const tiles: LpTile[] = [
  { key: "aum", tooltipId: "e2e-aum", label: "AUM", description: "Capital contributed by LPs.", value: 1_100_000, format: "usd", primary: true },
  { key: "projected", tooltipId: "e2e-projected", label: "Projected", description: "Estimated gross value.", value: 1_100_000, format: "usd", primary: true },
  { key: "pending", tooltipId: "e2e-pending", label: "Pending", description: "Capital not yet posted.", value: 175_000, format: "usd" },
  { key: "multiple", tooltipId: "e2e-multiple", label: "Multiple", description: "Projected divided by cost.", value: 1, format: "x" },
];

export function E2eViewAsPreview() {
  const [current, setCurrent] = useState(LPS[0]!.id);
  return (
    <div className="lp-portal-shell">
      <h1 className="sr-only">View-as preview</h1>
      <LpPortalViews
        initial="me"
        fundTiles={tiles}
        meTiles={tiles}
        viewAs={{ lps: LPS, current }}
        onViewAs={setCurrent}
        fund={<p className="sr-only">Fund view</p>}
        me={<p className="sr-only">My position</p>}
      />
    </div>
  );
}
