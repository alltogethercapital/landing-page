"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export function LpViewAsPicker({
  lps,
  current,
  active,
  onSelect,
}: {
  lps: { id: string; name: string }[];
  current: string;
  active?: boolean;
  onSelect: (id: string) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const labelId = useId();
  const listId = useId();
  const currentIndex = Math.max(0, lps.findIndex((lp) => lp.id === current));
  const currentLp = lps[currentIndex] ?? lps[0];
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(currentIndex);

  useEffect(() => {
    setHighlight(currentIndex);
  }, [currentIndex]);

  useEffect(() => {
    if (!open) return;
    setHighlight(currentIndex);
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, currentIndex]);

  useEffect(() => {
    if (!open) return;
    const option = listRef.current?.querySelector<HTMLElement>(`[data-index="${highlight}"]`);
    option?.scrollIntoView({ block: "nearest" });
  }, [open, highlight]);

  if (!currentLp) return null;

  const choose = (id: string) => {
    setOpen(false);
    if (id === current) return;
    onSelect(id);
  };

  const move = (direction: 1 | -1) => {
    if (lps.length === 0) return;
    setHighlight((index) => (index + direction + lps.length) % lps.length);
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) setOpen(true);
      else move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) setOpen(true);
      else move(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      if (!open) setOpen(true);
      setHighlight(0);
    } else if (event.key === "End") {
      event.preventDefault();
      if (!open) setOpen(true);
      setHighlight(lps.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      if (open) {
        event.preventDefault();
        const lp = lps[highlight] ?? currentLp;
        choose(lp.id);
      }
    }
  };

  const activeOptionId = open ? `${listId}-${lps[highlight]?.id ?? currentLp.id}` : undefined;

  return (
    <div
      ref={rootRef}
      className="lp-view-as"
      data-active={active ? "true" : undefined}
      data-open={open ? "true" : undefined}
    >
      <button
        type="button"
        className="lp-view-as-trigger"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeOptionId}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onTriggerKeyDown}
        onBlur={(event) => {
          if (rootRef.current?.contains(event.relatedTarget as Node)) return;
          setOpen(false);
        }}
      >
        <span id={labelId} className="lp-view-as-label">Viewing as</span>
        <span className="lp-view-as-name">{currentLp.name}</span>
        <svg className="lp-view-as-caret" viewBox="0 0 10 6" width="8" height="5" aria-hidden="true">
          <path d="M1 1.2 L5 5 L9 1.2" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="square" />
        </svg>
      </button>
      <ul
        ref={listRef}
        id={listId}
        className="lp-view-as-menu"
        role="listbox"
        aria-labelledby={labelId}
        aria-hidden={!open}
        inert={!open}
      >
        {lps.map((lp, index) => (
          <li
            key={lp.id}
            id={`${listId}-${lp.id}`}
            role="option"
            tabIndex={-1}
            data-index={index}
            aria-selected={lp.id === current}
            data-active={index === highlight ? "true" : undefined}
            onMouseEnter={() => setHighlight(index)}
            onPointerDown={(event) => {
              event.preventDefault();
              choose(lp.id);
            }}
          >
            {lp.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
