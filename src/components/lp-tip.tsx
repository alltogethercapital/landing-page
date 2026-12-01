"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

// Hover or keyboard focus on desktop, tap to toggle on touch.
// When given children, the value itself is the trigger — no trailing glyph.
// The bubble anchors to the nearest positioned ancestor (the table row),
// so cell overflow never clips it.
export function LpTip({
  text,
  label,
  up = false,
  children,
}: {
  text: string;
  label: string;
  up?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const hasValue = children != null;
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
  const toggle = () => setOpen((value) => !value);
  return (
    <span ref={ref} className={`lp-tip${open ? " is-open" : ""}${up ? " lp-tip--up" : ""}${hasValue ? " lp-tip--value" : ""}`}>
      {hasValue ? (
        <span
          className="lp-tip-trigger lp-tip-trigger--value"
          role="button"
          tabIndex={0}
          aria-label={`About ${label}`}
          aria-describedby={id}
          aria-expanded={open}
          onClick={toggle}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              toggle();
            }
          }}
        >
          {children}
        </span>
      ) : (
        <button
          type="button"
          className="lp-tip-trigger"
          aria-label={`About ${label}`}
          aria-describedby={id}
          aria-expanded={open}
          onClick={toggle}
        >
          <span className="lp-tip-dot" aria-hidden="true">i</span>
        </button>
      )}
      <span role="tooltip" id={id} className="lp-tip-bubble">{text}</span>
    </span>
  );
}
