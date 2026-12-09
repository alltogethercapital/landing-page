"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";

type OverflowEdges = {
  start: boolean;
  end: boolean;
};

function measure(element: HTMLElement): OverflowEdges {
  // Overflow is judged by the table's own layout width, not scrollWidth: hit-area
  // pseudo-elements on the header tips poke a few pixels past the frame without clipping anything.
  const style = getComputedStyle(element);
  const inner =
    element.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
  const content = element.firstElementChild instanceof HTMLElement ? element.firstElementChild : null;
  const contentWidth = content ? content.offsetWidth : element.scrollWidth;
  if (contentWidth - inner <= 1) {
    if (element.scrollLeft !== 0) element.scrollLeft = 0;
    return { start: false, end: false };
  }
  const max = Math.max(element.scrollWidth - element.clientWidth, 0);
  const start = element.scrollLeft > 1;
  const atEnd = start && element.scrollLeft >= max - 1;
  // One edge is always true while the table overflows, so the flag never flickers off mid-scroll.
  return { start, end: !atEnd };
}

export function LpScrollArea({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const viewRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<OverflowEdges>({ start: false, end: false });

  const update = useCallback(() => {
    const view = viewRef.current;
    if (!view) return;
    const next = measure(view);
    setEdges((current) => (
      current.start === next.start && current.end === next.end ? current : next
    ));
  }, []);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.scrollLeft = 0;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(view);
    if (view.firstElementChild) observer.observe(view.firstElementChild);
    view.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      view.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  return (
    <div
      className={["lp-scroll-area", className].filter(Boolean).join(" ")}
      data-overflow-start={edges.start ? "true" : undefined}
      data-overflow-end={edges.end ? "true" : undefined}
    >
      <div className="lp-scroll-area-view" ref={viewRef}>
        {children}
      </div>
    </div>
  );
}
