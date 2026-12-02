"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { UIIcon } from "@/components/icons";
import { placeTipElement } from "@/lib/lp-anchor-tip";

// Portfolio header label with an info tooltip: hover or focus on desktop,
// tap to toggle on touch. The bubble is fixed and collision-aware, always
// anchored to the icon — never to the stat cell or the summary grid.
export function LpMetricLabel({ label, description, tooltipId }: { label: string; description: string; tooltipId: string }) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const visible = open || hovered || focused;
  const ref = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  const update = useCallback(() => {
    const trigger = ref.current;
    const tip = tipRef.current;
    if (!trigger || !tip || !visible) return;
    placeTipElement(trigger, tip);
  }, [visible]);

  useLayoutEffect(() => {
    if (!visible) {
      if (tipRef.current) delete tipRef.current.dataset.open;
      return;
    }
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [visible, update]);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event instanceof PointerEvent && ref.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <span className="lp-summary-label">
      <span>{label}</span>
      <span
        ref={ref}
        className={`lp-summary-term${open ? " is-open" : ""}`}
        tabIndex={0}
        role="button"
        aria-label={`About ${label}`}
        aria-describedby={tooltipId}
        aria-expanded={visible}
        onClick={() => setOpen((value) => !value)}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <span className="lp-summary-info" aria-hidden="true"><UIIcon name="info" /></span>
        <span ref={tipRef} className="lp-summary-tooltip" id={tooltipId} role="tooltip">
          {description}
        </span>
      </span>
    </span>
  );
}
