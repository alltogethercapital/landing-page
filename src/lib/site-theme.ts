export const SITE_THEME_STORAGE_KEY = "machine-spirit-theme-v2";
export const SITE_THEME_DEFAULT: "light" | "dark" = "light";

export const SITE_FAVICONS = {
  dark: {
    svg: "/brand/favicon/dark.svg",
    png: "/brand/favicon/dark-32.png",
    apple: "/brand/favicon/dark-180.png",
  },
  light: {
    svg: "/brand/favicon/light.svg",
    png: "/brand/favicon/light-32.png",
    apple: "/brand/favicon/light-180.png",
  },
} as const;

export type SiteTheme = "light" | "dark";

const FAVICON_ATTR = "data-site-favicon";

function faviconHref(link: HTMLLinkElement, pack: (typeof SITE_FAVICONS)[SiteTheme]) {
  const rel = link.rel.toLowerCase();
  const sizes = link.sizes?.value || link.getAttribute("sizes") || "";
  const type = link.type || "";
  const href = link.getAttribute("href") || "";
  if (rel.includes("apple-touch-icon") || sizes.includes("180")) return pack.apple;
  if (type.includes("svg") || href.includes(".svg")) return pack.svg;
  return pack.png;
}

/** Swap tab icons to match the active theme. Never removes framework-owned <link> tags. */
export function applySiteFavicons(theme: SiteTheme) {
  if (typeof document === "undefined") return;
  const pack = SITE_FAVICONS[theme];
  const head = document.head;
  if (!head) return;
  for (const node of Array.from(head.querySelectorAll("link[rel='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']"))) {
    if (!(node instanceof HTMLLinkElement)) continue;
    const href = faviconHref(node, pack);
    if (node.getAttribute("href") !== href) node.setAttribute("href", href);
  }
  const upsert = (rel: string, href: string, type?: string, sizes?: string) => {
    const key = `${rel}:${type ?? ""}:${sizes ?? ""}`;
    let el = head.querySelector(`link[${FAVICON_ATTR}="1"][data-key="${key}"]`) as HTMLLinkElement | null;
    if (!el) {
      el = document.createElement("link");
      el.setAttribute(FAVICON_ATTR, "1");
      el.setAttribute("data-key", key);
      el.rel = rel;
      head.appendChild(el);
    }
    if (type) el.type = type;
    if (sizes) el.sizes = sizes;
    if (el.getAttribute("href") !== href) el.setAttribute("href", href);
  };
  upsert("icon", pack.svg, "image/svg+xml");
  upsert("icon", pack.png, "image/png", "32x32");
  upsert("apple-touch-icon", pack.apple, undefined, "180x180");
}

// New visitors start light. An explicit choice persists in localStorage.
// Favicons are pointed at the matching mark in the same tick, and again if
// the framework injects its own <link rel=icon>, so the tab icon matches first paint.
export const SITE_THEME_SCRIPT = `(() => {
  const params = new URLSearchParams(location.search);
  let theme = params.get('theme');
  if (theme !== 'light' && theme !== 'dark') {
    try { theme = localStorage.getItem('${SITE_THEME_STORAGE_KEY}'); } catch {}
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = '${SITE_THEME_DEFAULT}';
  }
  document.documentElement.dataset.siteTheme = theme;
  const packs = {
    dark: { svg: '${SITE_FAVICONS.dark.svg}', png: '${SITE_FAVICONS.dark.png}', apple: '${SITE_FAVICONS.dark.apple}' },
    light: { svg: '${SITE_FAVICONS.light.svg}', png: '${SITE_FAVICONS.light.png}', apple: '${SITE_FAVICONS.light.apple}' },
  };
  const attr = '${FAVICON_ATTR}';
  const hrefFor = (node, pack) => {
    const rel = (node.rel || '').toLowerCase();
    const sizes = node.sizes && node.sizes.value ? node.sizes.value : (node.getAttribute('sizes') || '');
    const type = node.type || '';
    const href = node.getAttribute('href') || '';
    if (rel.indexOf('apple-touch-icon') !== -1 || sizes.indexOf('180') !== -1) return pack.apple;
    if (type.indexOf('svg') !== -1 || href.indexOf('.svg') !== -1) return pack.svg;
    return pack.png;
  };
  const apply = () => {
    const pack = packs[theme];
    const head = document.head;
    if (!head) return;
    for (const node of Array.from(head.querySelectorAll("link[rel='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']"))) {
      const href = hrefFor(node, pack);
      if (node.getAttribute('href') !== href) node.setAttribute('href', href);
    }
    const upsert = (rel, href, type, sizes) => {
      const key = rel + ':' + (type || '') + ':' + (sizes || '');
      let el = head.querySelector('link[' + attr + '="1"][data-key="' + key + '"]');
      if (!el) {
        el = document.createElement('link');
        el.setAttribute(attr, '1');
        el.setAttribute('data-key', key);
        el.rel = rel;
        head.appendChild(el);
      }
      if (type) el.type = type;
      if (sizes) el.sizes = sizes;
      if (el.getAttribute('href') !== href) el.setAttribute('href', href);
    };
    upsert('icon', pack.svg, 'image/svg+xml');
    upsert('icon', pack.png, 'image/png', '32x32');
    upsert('apple-touch-icon', pack.apple, undefined, '180x180');
  };
  apply();
  const head = document.head;
  if (!head || typeof MutationObserver !== 'function') return;
  const mo = new MutationObserver(apply);
  mo.observe(head, { childList: true });
  const stop = () => mo.disconnect();
  document.addEventListener('DOMContentLoaded', stop, { once: true });
  setTimeout(stop, 2000);
})();`;
