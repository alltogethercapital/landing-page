"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { BASE_FRAME_CSS, PRESETS, TOTAL, pad2 } from "./presets";
import {
  clearPickerState,
  loadFavorites,
  saveFavorites,
  savePickerState,
  setBordersParam,
  type PickerState,
} from "./state";

const PICKER_CSS = [
  ".mscbp{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483100;font-family:var(--font-atlas-typewriter),ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.2;color:#eeece6;-webkit-font-smoothing:antialiased;max-width:calc(100vw - 24px)}",
  ".mscbp *{box-sizing:border-box}",
  ".mscbp button{font:inherit;color:inherit;background:none;border:0;margin:0;cursor:pointer;border-radius:0}",
  ".mscbp-bar{display:flex;align-items:stretch;background:rgba(12,13,12,.92);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.35),0 1px 0 rgba(255,255,255,.06) inset;height:40px}",
  ".mscbp-btn{min-width:36px;padding:0 10px;display:flex;align-items:center;justify-content:center;border-left:1px solid rgba(255,255,255,.09)!important;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}",
  ".mscbp-btn:first-child{border-left:0!important}",
  ".mscbp-btn:hover,.mscbp-btn:focus-visible{background:rgba(255,255,255,.08)!important;outline:none}",
  ".mscbp-btn[aria-pressed=true]{color:#ffc15a}",
  ".mscbp-arrow{font-size:14px;letter-spacing:0}",
  ".mscbp-label{flex:1 1 auto;min-width:0;max-width:440px;flex-direction:column;align-items:flex-start!important;justify-content:center;text-align:left;text-transform:none!important;letter-spacing:0!important;gap:3px;padding:0 14px!important}",
  ".mscbp-title{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px}",
  ".mscbp-title b{font-weight:500;color:#fff}",
  ".mscbp-title i{font-style:normal;opacity:.5}",
  ".mscbp-desc{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;opacity:.55}",
  ".mscbp-star{font-size:14px}",
  ".mscbp-star[aria-pressed=true]{color:#ffc15a}",
  ".mscbp-fx[aria-pressed=false]{opacity:.55}",
  ".mscbp-mini{height:32px;padding:0 12px;display:flex;align-items:center;gap:8px;background:rgba(12,13,12,.92);border:1px solid rgba(255,255,255,.14);letter-spacing:.06em;text-transform:uppercase}",
  ".mscbp-list{position:absolute;left:50%;bottom:50px;transform:translateX(-50%);width:min(760px,calc(100vw - 24px));max-height:min(62vh,560px);overflow:auto;background:rgba(12,13,12,.96);border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 50px rgba(0,0,0,.45);padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(228px,1fr));gap:4px;scrollbar-width:thin}",
  ".mscbp-head{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;padding:4px 6px 8px;opacity:.6;letter-spacing:.08em;text-transform:uppercase;font-size:10px}",
  ".mscbp-item{display:flex;align-items:center;border:1px solid transparent}",
  ".mscbp-item:hover{background:rgba(255,255,255,.06)}",
  ".mscbp-item[data-active=true]{border-color:rgba(255,193,90,.7);background:rgba(255,193,90,.07)}",
  ".mscbp-pick{flex:1;display:flex;align-items:center;gap:9px;padding:6px;text-align:left;min-width:0}",
  ".mscbp-sw{flex:none;width:22px;height:22px;position:relative;box-shadow:0 0 0 1px rgba(255,255,255,.18)}",
  ".mscbp-sw:after{content:'';position:absolute;inset:4px;background:#e3e5e0;box-shadow:0 0 0 1px rgba(0,0,0,.25)}",
  ".mscbp-num{opacity:.55;flex:none}",
  ".mscbp-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".mscbp-istar{flex:none;width:28px;height:28px;opacity:.35;font-size:13px}",
  ".mscbp-istar[aria-pressed=true]{opacity:1;color:#ffc15a}",
  ".mscbp-fxdot{flex:none;font-size:9px;opacity:.45;letter-spacing:.06em}",
  "@media (max-width:720px){.mscbp-desc{display:none}.mscbp-label{max-width:46vw}.mscbp-btn{min-width:32px;padding:0 8px}.mscbp-copy{display:none!important}}",
].join("\n");

type Props = { initial: PickerState; onExit: () => void };

export default function BorderPicker({ initial, onExit }: Props) {
  const pathname = usePathname();
  const [n, setN] = useState(initial.n);
  const [fxMap, setFxMap] = useState<Record<string, boolean>>(initial.fx);
  const [collapsed, setCollapsed] = useState(!!initial.collapsed);
  const [open, setOpen] = useState(false);
  const [favs, setFavs] = useState<number[]>(() => loadFavorites());
  const [copied, setCopied] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const scheduleRef = useRef<(reset?: boolean) => void>(() => {});

  const preset = PRESETS[n - 1];
  const fx = fxMap[String(n)] ?? preset.fx;
  const isFav = favs.includes(n);

  const step = useCallback((d: number) => {
    setN((v) => ((v - 1 + d + TOTAL) % TOTAL) + 1);
  }, []);

  // Persist + keep ?borders=NN in the URL, including after client navigation.
  useEffect(() => {
    savePickerState({ n, fx: fxMap, collapsed });
    setBordersParam(n);
  }, [n, fxMap, collapsed, pathname]);

  useEffect(() => {
    scheduleRef.current(true);
  }, [pathname, n]);

  // Native scrollbar is hidden only while the picker is on.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("mscf-on");
    return () => root.classList.remove("mscf-on");
  }, []);

  // Keyboard: arrows cycle, Escape closes the list.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || t.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])"))) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step(-1);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  // Scroll tracking (thumbs), scroll glow and click glow. One rAF per frame.
  useEffect(() => {
    const root = frameRef.current;
    if (!root) return;
    const docEl = () => document.scrollingElement ?? document.documentElement;
    let scroller: Element = docEl();
    let raf = 0;
    let timer = 0;
    const measure = () => {
      raf = 0;
      const isDoc = scroller === docEl() || !scroller.isConnected;
      if (!scroller.isConnected) scroller = docEl();
      const top = isDoc ? window.scrollY : scroller.scrollTop;
      const h = isDoc ? Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) : scroller.scrollHeight;
      const vh = isDoc ? window.innerHeight : scroller.clientHeight;
      const scrollable = h > vh + 1;
      const p = scrollable ? Math.min(1, Math.max(0, top / (h - vh))) : 0;
      const r = scrollable ? Math.max(vh / h, 0.04) : 1;
      root.style.setProperty("--p", p.toFixed(5));
      root.style.setProperty("--r", r.toFixed(5));
      root.style.setProperty("--s", String(Math.round(top)));
      root.style.setProperty("--sy", (8 + p * 84).toFixed(2) + "%");
    };
    const schedule = (reset?: boolean) => {
      if (reset) scroller = docEl();
      if (!raf) raf = requestAnimationFrame(measure);
    };
    scheduleRef.current = schedule;
    const onScroll = (e: Event) => {
      const t = e.target;
      if (t instanceof Element && t !== document.documentElement && t !== document.body) {
        if (t.clientHeight < window.innerHeight * 0.5 || t.scrollHeight <= t.clientHeight + 1) return;
        scroller = t;
      } else {
        scroller = docEl();
      }
      schedule();
      const glow = root.querySelector(".fx-scroll");
      if (glow) {
        glow.classList.add("on");
        window.clearTimeout(timer);
        timer = window.setTimeout(() => glow.classList.remove("on"), 160);
      }
    };
    const onDown = (e: PointerEvent) => {
      const glow = root.querySelector<HTMLElement>(".fx-click");
      if (!glow) return;
      // Snap the glow to the nearest frame edge, like Nous.
      const w = window.innerWidth;
      const h = window.innerHeight;
      const x = e.clientX;
      const y = e.clientY;
      const d = [y, h - y, x, w - x];
      const m = d.indexOf(Math.min(...d));
      const cx = m === 2 ? 0 : m === 3 ? w : x;
      const cy = m === 0 ? 0 : m === 1 ? h : y;
      glow.style.setProperty("--cx", cx + "px");
      glow.style.setProperty("--cy", cy + "px");
      glow.classList.remove("on");
      void glow.offsetWidth;
      glow.classList.add("on");
    };
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    const onResize = () => schedule();
    window.addEventListener("resize", onResize);
    window.addEventListener("pointerdown", onDown, { passive: true });
    const ro = new ResizeObserver(() => schedule());
    ro.observe(document.body);
    measure();
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      scheduleRef.current = () => {};
    };
  }, []);

  const toggleFav = (k: number) => {
    setFavs((f) => {
      const next = f.includes(k) ? f.filter((x) => x !== k) : [...f, k].sort((a, b) => a - b);
      saveFavorites(next);
      return next;
    });
  };

  const toggleFx = () => setFxMap((m) => ({ ...m, [String(n)]: !fx }));

  const copyPick = async () => {
    const url = window.location.origin + "/?borders=" + pad2(n) + "&fx=" + (fx ? "1" : "0");
    const text = "Border pick #" + pad2(n) + " · " + preset.name + " · FX " + (fx ? "on" : "off") + "\n" + url;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const exit = () => {
    clearPickerState();
    setBordersParam(null);
    document.documentElement.classList.remove("mscf-on");
    onExit();
  };

  const frameStyle = useMemo(
    () =>
      ({
        "--fb": Math.max(preset.band, 6) + "px",
        "--fx": preset.fxc[0],
        "--fx2": preset.fxc[1],
      }) as CSSProperties,
    [preset],
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: BASE_FRAME_CSS + preset.css + "\n" + PICKER_CSS }} />
      <div id="mscf" ref={frameRef} data-preset={pad2(n)} aria-hidden="true" style={frameStyle}>
        <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: preset.html }} key={n} />
        {fx ? (
          <>
            <div className="fx fx-amb" />
            <div className="fx fx-scroll" />
            <div className="fx fx-click" />
          </>
        ) : null}
      </div>

      <div className="mscbp" role="toolbar" aria-label="Border picker">
        {collapsed ? (
          <button type="button" className="mscbp-mini" onClick={() => setCollapsed(false)} title="Show border picker">
            <span>Borders #{pad2(n)}</span>
            <span aria-hidden="true">▴</span>
          </button>
        ) : (
          <>
            {open ? (
              <div className="mscbp-list" role="listbox" aria-label="All borders">
                <div className="mscbp-head">
                  <span>30 borders · ← → to cycle</span>
                  <span>{favs.length ? "★ " + favs.map(pad2).join(" ") : "☆ star to shortlist"}</span>
                </div>
                {PRESETS.map((p) => {
                  const pf = fxMap[String(p.n)] ?? p.fx;
                  return (
                    <div className="mscbp-item" key={p.n} data-active={p.n === n} role="option" aria-selected={p.n === n}>
                      <button
                        type="button"
                        className="mscbp-pick"
                        onClick={() => {
                          setN(p.n);
                          setOpen(false);
                        }}
                        title={p.desc}
                      >
                        <span className="mscbp-sw" style={{ background: p.sw }} />
                        <span className="mscbp-num">{pad2(p.n)}</span>
                        <span className="mscbp-name">{p.name}</span>
                      </button>
                      <span className="mscbp-fxdot">{pf ? "FX" : ""}</span>
                      <button
                        type="button"
                        className="mscbp-istar"
                        aria-pressed={favs.includes(p.n)}
                        aria-label={"Favorite " + pad2(p.n)}
                        onClick={() => toggleFav(p.n)}
                      >
                        {favs.includes(p.n) ? "★" : "☆"}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : null}
            <div className="mscbp-bar">
              <button type="button" className="mscbp-btn mscbp-arrow" onClick={() => step(-1)} aria-label="Previous border" title="Previous (←)">
                ←
              </button>
              <button
                type="button"
                className="mscbp-btn mscbp-label"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                title="Jump to any border"
              >
                <span className="mscbp-title">
                  <b>#{pad2(n)}</b> <i>/ {TOTAL}</i> · {preset.name}
                </span>
                <span className="mscbp-desc">{preset.desc}</span>
              </button>
              <button type="button" className="mscbp-btn mscbp-arrow" onClick={() => step(1)} aria-label="Next border" title="Next (→)">
                →
              </button>
              <button
                type="button"
                className="mscbp-btn mscbp-star"
                aria-pressed={isFav}
                onClick={() => toggleFav(n)}
                title={isFav ? "Remove from favorites" : "Add to favorites"}
                aria-label="Favorite"
              >
                {isFav ? "★" : "☆"}
              </button>
              <button type="button" className="mscbp-btn mscbp-fx" aria-pressed={fx} onClick={toggleFx} title="Edge shimmer + click/scroll glow">
                FX
              </button>
              <button type="button" className="mscbp-btn mscbp-copy" onClick={copyPick} title="Copy this pick">
                {copied ? "Copied" : "Copy pick"}
              </button>
              <button
                type="button"
                className="mscbp-btn"
                onClick={() => {
                  setOpen(false);
                  setCollapsed(true);
                }}
                aria-label="Minimize"
                title="Minimize"
              >
                –
              </button>
              <button type="button" className="mscbp-btn" onClick={exit} aria-label="Exit border picker" title="Exit">
                ×
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
