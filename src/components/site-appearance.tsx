"use client";

import { type RefObject, useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { applySiteFavicons, SITE_THEME_DEFAULT, SITE_THEME_STORAGE_KEY, type SiteTheme } from "@/lib/site-theme";
import { UIIcon } from "@/components/icons";

const STORAGE_KEY = SITE_THEME_STORAGE_KEY;
const CHANGE_EVENT = "machine-spirit-theme-change";
let sessionTheme: SiteTheme | null = null;

function getTheme(): SiteTheme {
  const requested = new URLSearchParams(window.location.search).get("theme");
  if (requested === "light" || requested === "dark") return requested;
  if (sessionTheme) return sessionTheme;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Dark remains the default when storage is disabled.
  }
  return SITE_THEME_DEFAULT;
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    sessionTheme = null;
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("popstate", onChange);
  };
}

function getServerTheme(): SiteTheme {
  return SITE_THEME_DEFAULT;
}

export function setSiteTheme(nextTheme: SiteTheme) {
  sessionTheme = nextTheme;
  document.documentElement.dataset.siteTheme = nextTheme;
  applySiteFavicons(nextTheme);
  try {
    window.localStorage.setItem(STORAGE_KEY, nextTheme);
  } catch {
    // The selected appearance still works for this page view.
  }
  const url = new URL(window.location.href);
  if (url.searchParams.has("theme")) {
    url.searchParams.set("theme", nextTheme);
    window.history.replaceState(window.history.state, "", url);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Film grain, built the way a projector gate jitters: one sheet of random
 * pixels is painted once, laid out at twice the frame, and jumped to a new
 * offset in ten hard steps (no tweening). Grain size, tint and density are
 * theme tokens: --site-grain-color, --site-grain-opacity, --site-grain-scale.
 */
function paintGrain(canvas: HTMLCanvasElement, host: HTMLElement) {
  const rect = host.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const styles = getComputedStyle(host);
  const scale = Math.max(1, Math.min(8, Number.parseFloat(styles.getPropertyValue("--site-grain-scale")) || 3));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.floor((rect.width * 2 * dpr) / scale));
  const height = Math.max(1, Math.floor((rect.height * 2 * dpr) / scale));
  const tint = parseTint(styles.getPropertyValue("--site-grain-color"));
  const key = `${width}x${height}:${tint.join(",")}`;
  if (canvas.dataset.grainKey === key) return;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return;
  const image = context.createImageData(width, height);
  const data = image.data;
  const [r, g, b] = tint;
  for (let index = 0; index < data.length; index += 4) {
    const level = ((Math.random() * 256) | 0) / 255;
    data[index] = r * level;
    data[index + 1] = g * level;
    data[index + 2] = b * level;
    // About a third of grains print at full strength; the rest are partial.
    data[index + 3] = Math.random() < 0.35 ? 255 : 80 + ((Math.random() * 160) | 0);
  }
  context.putImageData(image, 0, 0);
  canvas.dataset.grainKey = key;
}

function parseTint(value: string): [number, number, number] {
  const match = value.match(/(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})/);
  if (!match) return [255, 255, 255];
  return [Number(match[1]), Number(match[2]), Number(match[3])].map((n) => Math.min(255, n)) as [number, number, number];
}

function useFilmGrain(hostRef: RefObject<HTMLDivElement | null>, canvasRef: RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    let frame = 0;
    let timer = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    const paint = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = host.getBoundingClientRect();
        lastWidth = rect.width;
        lastHeight = rect.height;
        paintGrain(canvas, host);
      });
    };
    // Phones resize the viewport as the URL bar slides; only repaint for real changes.
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const rect = host.getBoundingClientRect();
        if (Math.abs(rect.width - lastWidth) > 1 || Math.abs(rect.height - lastHeight) > 140) paint();
      }, 120);
    };
    const onVisibility = () => {
      host.dataset.grainPaused = document.hidden ? "true" : "false";
    };
    const themeObserver = new MutationObserver(paint);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-theme"] });
    const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(host);
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    paint();
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      themeObserver.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hostRef, canvasRef]);
}

export function SiteGrain({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useFilmGrain(hostRef, canvasRef);
  return (
    <div ref={hostRef} className={`site-grain ${className}`} aria-hidden="true">
      <span className="site-grain-atmosphere" />
      <canvas ref={canvasRef} className="site-grain-film" />
    </div>
  );
}

export function SiteThemeToggle() {
  const pathname = usePathname();
  const isPortalRoute = pathname === "/lp" || pathname.startsWith("/lp/");
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  useEffect(() => {
    const selectedTheme = getTheme();
    sessionTheme = selectedTheme;
    document.documentElement.dataset.siteTheme = selectedTheme;
    applySiteFavicons(selectedTheme);
  }, [pathname, theme]);

  function toggleTheme() {
    setSiteTheme(theme === "light" ? "dark" : "light");
  }

  return (
    <button
      type="button"
      className={`site-theme-toggle${isPortalRoute ? " site-theme-toggle--portal" : ""}`}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      onClick={toggleTheme}
    >
      <UIIcon name={theme === "light" ? "moon" : "sun"} animateOnHover />
    </button>
  );
}

export function SiteAppearance() {
  return (
    <>
      <SiteGrain className="site-grain--background" />
      <SiteThemeToggle />
    </>
  );
}
