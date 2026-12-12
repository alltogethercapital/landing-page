/** Activation + persistence for the ?borders= picker. Nothing here runs for
 * regular visitors beyond a URL/sessionStorage check. */

export const SESSION_KEY = "msc-border-picker";
export const FAVORITES_KEY = "msc-border-favorites";
export const PRESET_COUNT = 30;

export type PickerState = {
  n: number;
  /** Per-preset FX overrides; missing entries use the preset default. */
  fx: Record<string, boolean>;
  collapsed?: boolean;
};

function load(): PickerState | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as PickerState;
    if (typeof v?.n !== "number" || v.n < 1 || v.n > PRESET_COUNT) return null;
    return { n: v.n, fx: v.fx && typeof v.fx === "object" ? v.fx : {}, collapsed: !!v.collapsed };
  } catch {
    return null;
  }
}

export function savePickerState(s: PickerState) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {}
}

export function clearPickerState() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {}
}

/** Rewrites the current URL's borders/fx params without a navigation. */
export function setBordersParam(n: number | null) {
  const url = new URL(window.location.href);
  const before = url.search;
  if (n === null) {
    url.searchParams.delete("borders");
    url.searchParams.delete("fx");
  } else {
    url.searchParams.set("borders", String(n).padStart(2, "0"));
    url.searchParams.delete("fx");
  }
  if (url.search === before) return;
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

/** Returns the picker state when the picker should be on, else null. */
export function readActivation(): PickerState | null {
  const url = new URL(window.location.href);
  const q = url.searchParams.get("borders");
  if (q !== null) {
    const v = q.trim().toLowerCase();
    const n = /^\d{1,2}$/.test(v) ? parseInt(v, 10) : NaN;
    if (n >= 1 && n <= PRESET_COUNT) {
      const prev = load();
      const fx = { ...(prev?.fx ?? {}) };
      const fxq = url.searchParams.get("fx");
      if (fxq === "1" || fxq === "0") fx[String(n)] = fxq === "1";
      const next: PickerState = { n, fx, collapsed: prev?.collapsed ?? false };
      savePickerState(next);
      return next;
    }
    // ?borders=0 / off / anything invalid turns the picker off.
    clearPickerState();
    setBordersParam(null);
    return null;
  }
  return load();
}

export function loadFavorites(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "number") : [];
  } catch {
    return [];
  }
}

export function saveFavorites(f: number[]) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(f));
  } catch {}
}
