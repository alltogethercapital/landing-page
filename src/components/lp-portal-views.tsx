"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LpMetricLabel } from "@/components/lp-metric-label";
import { LpViewAsPicker } from "@/components/lp-view-as-picker";

export type LpView = "fund" | "me";

export type LpTile = {
  key: string;
  tooltipId: string;
  label: string;
  description: string;
  value: number;
  format: "usd" | "pct" | "x";
  primary?: boolean;
};

export const LP_VIEW_COOKIE = "lp_view";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function formatTile(value: number, format: LpTile["format"]) {
  if (format === "pct") return `${(value * 100).toFixed(2)}%`;
  if (format === "x") return `${value.toFixed(2)}×`;
  return usd.format(value);
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Tile value that eases to its new number when the view switches.
function TileValue({ value, format }: { value: number; format: LpTile["format"] }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value || prefersReducedMotion() || format !== "usd" && format !== "pct" && format !== "x") {
      setShown(value);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - began) / 360, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(start + (value - start) * eased);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, format]);
  return <>{formatTile(shown, format)}</>;
}

function writeView(view: LpView) {
  document.cookie = `${LP_VIEW_COOKIE}=${view}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * One portal, two scales: Fund (shared LP portal) and My position (this LP's
 * look-through share). Both bodies are server-rendered once; switching is
 * client-side, mirrored to ?view= (linkable, back button) and remembered.
 */
export function LpPortalViews({
  initial,
  fundTiles,
  meTiles,
  fund,
  me,
  viewAs,
  onViewAs,
}: {
  initial: LpView;
  fundTiles: LpTile[];
  meTiles?: LpTile[];
  fund: ReactNode;
  me?: ReactNode;
  viewAs?: { lps: { id: string; name: string }[]; current: string };
  onViewAs?: (id: string) => void;
}) {
  const router = useRouter();
  const canToggle = Boolean(me && meTiles);
  const [view, setView] = useState<LpView>(canToggle ? initial : "fund");
  const tiles = view === "me" && meTiles ? meTiles : fundTiles;

  useEffect(() => {
    if (!canToggle) return;
    writeView(view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!canToggle) return;
    const onPopState = () => {
      const param = new URLSearchParams(window.location.search).get("view");
      const next = param === "fund" ? "fund" : "me";
      setView(next);
      writeView(next);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [canToggle]);

  const select = useCallback((next: LpView) => {
    if (next === view) return;
    setView(next);
    writeView(next);
    const url = new URL(window.location.href);
    url.searchParams.set("view", next);
    url.searchParams.delete("company");
    window.history.pushState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [view]);

  return (
    <>
      {canToggle ? (
        <div className="lp-view-bar">
          <div className="lp-allocation-toggle lp-view-toggle" role="group" aria-label="Portfolio view">
            <button type="button" aria-pressed={view === "me"} onClick={() => select("me")}>My position</button>
            <button type="button" aria-pressed={view === "fund"} onClick={() => select("fund")}>Fund</button>
          </div>
          {viewAs && viewAs.lps.length > 0 && view === "me" ? (
            <LpViewAsPicker
              lps={viewAs.lps}
              current={viewAs.current}
              active={view === "me"}
              onSelect={(id) => {
                if (onViewAs) {
                  onViewAs(id);
                  return;
                }
                writeView("me");
                router.push(`/lp?view=me&as=${encodeURIComponent(id)}`, { scroll: false });
              }}
            />
          ) : null}
        </div>
      ) : null}

      <dl className={`lp-summary-grid ${tiles.length === 3 ? "lp-summary-grid--three" : "lp-summary-grid--four"}`} aria-label={view === "me" ? "Your position" : "Portfolio summary"}>
        {tiles.map((tile, index) => (
          <div key={index} className={tile.primary ? "lp-summary-metric--primary" : undefined}>
            <dt>
              <LpMetricLabel label={tile.label} tooltipId={tile.tooltipId} description={tile.description} />
            </dt>
            <dd><TileValue value={tile.value} format={tile.format} /></dd>
          </div>
        ))}
      </dl>

      <div className="lp-view-body" data-view="fund" hidden={view !== "fund"}>{fund}</div>
      {canToggle ? <div className="lp-view-body" data-view="me" hidden={view !== "me"}>{me}</div> : null}
    </>
  );
}
