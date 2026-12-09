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
 * TV static: every frame is a brand-new field of random pixels, painted in
 * place. Nothing slides, translates or cycles through a fixed set of sheets,
 * so no pattern can be seen drifting. New frames arrive about 20 times a
 * second, driven by requestAnimationFrame and throttled. Grain size, tint,
 * density and pace come from theme tokens: --site-grain-color,
 * --site-grain-opacity, --site-grain-scale, --site-grain-fps.
 */

// Native CSPRNG fills a scratch buffer several times faster than a JS PRNG,
// which keeps the finer 2px grain cheap on retina screens and phones.
// getRandomValues accepts at most 65,536 bytes per call.
const RANDOM_CHUNK = 16384;

function makeNoise() {
  return {
    fill(target: Uint32Array) {
      let offset = 0;
      while (offset < target.length) {
        const n = Math.min(RANDOM_CHUNK, target.length - offset);
        crypto.getRandomValues(target.subarray(offset, offset + n));
        offset += n;
      }
    },
  };
}

type GrainSurface = {
  context: CanvasRenderingContext2D;
  image: ImageData;
  pixels: Uint32Array;
  random: Uint32Array;
  lut: Uint32Array;
};

function buildGrainSurface(canvas: HTMLCanvasElement, host: HTMLElement, rect: DOMRect): GrainSurface | null {
  const styles = getComputedStyle(host);
  const scale = Math.max(1, Math.min(8, Number.parseFloat(styles.getPropertyValue("--site-grain-scale")) || 2));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // One grain cell per --site-grain-scale CSS pixels (2px).
  const width = Math.max(1, Math.ceil((rect.width * dpr) / scale));
  const height = Math.max(1, Math.ceil((rect.height * dpr) / scale));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return null;
  const image = context.createImageData(width, height);
  return {
    context,
    image,
    pixels: new Uint32Array(image.data.buffer),
    random: new Uint32Array(width * height),
    lut: buildLut(parseTint(styles.getPropertyValue("--site-grain-color"))),
  };
}

const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([0x0a0b0c0d]).buffer)[0] === 0x0d;

// Per tint: packed pixel value for every (alpha, level) pair, 256 x 256.
function buildLut(tint: [number, number, number]) {
  const lut = new Uint32Array(256 * 256);
  const [r, g, b] = tint;
  for (let alphaBits = 0; alphaBits < 256; alphaBits += 1) {
    // About a third of grains print at full strength; the rest are partial (80 to 239).
    // The partial branch only sees alphaBits 90..255, so remap that range to 0..159.
    const alpha = alphaBits < 90 ? 255 : 80 + (((alphaBits - 90) * 160) / 166 | 0);
    for (let level = 0; level < 256; level += 1) {
      const rr = Math.round((r * level) / 255);
      const gg = Math.round((g * level) / 255);
      const bb = Math.round((b * level) / 255);
      lut[(alphaBits << 8) | level] = LITTLE_ENDIAN
        ? ((alpha << 24) | (bb << 16) | (gg << 8) | rr) >>> 0
        : ((rr << 24) | (gg << 16) | (bb << 8) | alpha) >>> 0;
    }
  }
  return lut;
}

function paintStatic(surface: GrainSurface, noise: ReturnType<typeof makeNoise>) {
  const pixels = surface.pixels;
  const random = surface.random;
  const lut = surface.lut;
  noise.fill(random);
  for (let index = 0; index < pixels.length; index += 1) {
    pixels[index] = lut[random[index] & 65535];
  }
  surface.context.putImageData(surface.image, 0, 0);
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
    const noise = makeNoise();
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let surface: GrainSurface | null = null;
    let frame = 0;
    let timer = 0;
    let running = false;
    let lastPaint = -Infinity;
    let fps = 20;
    let lastWidth = 0;
    let lastHeight = 0;

    const readFps = () => {
      const value = Number.parseFloat(getComputedStyle(host).getPropertyValue("--site-grain-fps"));
      fps = Number.isFinite(value) && value > 0 ? Math.min(30, value) : 20;
    };

    const rebuild = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      lastWidth = rect.width;
      lastHeight = rect.height;
      surface = buildGrainSurface(canvas, host, rect);
      readFps();
      if (surface) paintStatic(surface, noise);
    };

    const tick = (now: number) => {
      if (!running) return;
      const interval = 1000 / fps;
      // 2ms slack so a 60Hz rAF tick that lands just before the interval still paints.
      if (now - lastPaint >= interval - 2) {
        lastPaint = now;
        if (surface) paintStatic(surface, noise);
      }
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      const shouldRun = !document.hidden && !motionQuery.matches;
      if (shouldRun && !running) {
        running = true;
        lastPaint = -Infinity;
        frame = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
      host.dataset.grainPaused = shouldRun ? "false" : "true";
    };

    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const rect = host.getBoundingClientRect();
        // Phones resize the viewport as the URL bar slides; only rebuild for real changes.
        if (Math.abs(rect.width - lastWidth) > 1 || Math.abs(rect.height - lastHeight) > 140) rebuild();
      }, 120);
    };
    const onTheme = () => rebuild();

    const themeObserver = new MutationObserver(onTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-theme"] });
    const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(host);
    document.addEventListener("visibilitychange", sync);
    motionQuery.addEventListener("change", sync);
    rebuild();
    sync();
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      themeObserver.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motionQuery.removeEventListener("change", sync);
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
      className="site-theme-toggle"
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
