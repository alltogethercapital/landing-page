"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { placeTipElement } from "@/lib/lp-anchor-tip";

// Hover or keyboard focus on desktop, tap to toggle on touch.
// When given children, the value itself is the trigger — no trailing glyph.
// The bubble is position:fixed and collision-aware, anchored to the trigger
// so table overflow never clips it and it never detaches to the row.
export function LpTip({
  text,
  label,
  up: _up = false,
  children,
}: {
  text: string;
  label: string;
  up?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const visible = open || hovered || focused;
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const hasValue = children != null;
  const setTrigger = (node: HTMLElement | null) => {
    triggerRef.current = node;
  };

  const update = useCallback(() => {
    const trigger = triggerRef.current;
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

  const toggle = () => setOpen((value) => !value);
  return (
    <span
      ref={ref}
      className={`lp-tip${open ? " is-open" : ""}${hasValue ? " lp-tip--value" : ""}`}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!ref.current?.contains(event.relatedTarget as Node)) setFocused(false);
      }}
    >
      {hasValue ? (
        <span
          ref={setTrigger}
          className="lp-tip-trigger lp-tip-trigger--value"
          role="button"
          tabIndex={0}
          aria-label={`About ${label}`}
          aria-describedby={id}
          aria-expanded={visible}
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
          ref={setTrigger}
          type="button"
          className="lp-tip-trigger"
          aria-label={`About ${label}`}
          aria-describedby={id}
          aria-expanded={visible}
          onClick={toggle}
        >
          <span className="lp-tip-dot" aria-hidden="true">i</span>
        </button>
      )}
      <span ref={tipRef} role="tooltip" id={id} className="lp-tip-bubble">{text}</span>
    </span>
  );
}
