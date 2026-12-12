"use client";

import { useEffect, useRef } from "react";

/** Permanent smoked-glass viewport frame. Server-rendered markup (no layout shift);
 *  the effect only drives the right-edge scroll thumb on desktop widths. */
export function SiteFrame() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const docEl = () => document.scrollingElement ?? document.documentElement;
    let scroller: Element = docEl();
    let raf = 0;

    const measure = () => {
      raf = 0;
      if (!desktop.matches) return;
      if (!scroller.isConnected) scroller = docEl();
      const isDoc = scroller === docEl();
      const top = isDoc ? window.scrollY : scroller.scrollTop;
      const h = isDoc ? Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) : scroller.scrollHeight;
      const vh = isDoc ? window.innerHeight : scroller.clientHeight;
      const scrollable = h > vh + 1;
      root.style.setProperty("--p", (scrollable ? Math.min(1, Math.max(0, top / (h - vh))) : 0).toFixed(5));
      root.style.setProperty("--r", (scrollable ? Math.max(vh / h, 0.04) : 1).toFixed(5));
      root.dataset.ready = "true";
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    const onScroll = (e: Event) => {
      const t = e.target;
      if (t instanceof Element && t !== document.documentElement && t !== document.body) {
        // Follow an app-level scroll container (e.g. the LP portal) only if it fills most of the viewport.
        if (t.clientHeight < window.innerHeight * 0.5 || t.scrollHeight <= t.clientHeight + 1) return;
        scroller = t;
      } else {
        scroller = docEl();
      }
      schedule();
    };

    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    desktop.addEventListener("change", schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    measure();
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", schedule);
      desktop.removeEventListener("change", schedule);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="msc-frame" ref={ref} aria-hidden="true">
      <div className="msc-frame__glass msc-frame__top" />
      <div className="msc-frame__glass msc-frame__bottom" />
      <div className="msc-frame__glass msc-frame__left" />
      <div className="msc-frame__glass msc-frame__right" />
      <div className="msc-frame__edge" />
      <div className="msc-frame__rail">
        <div className="msc-frame__thumb" />
      </div>
    </div>
  );
}
