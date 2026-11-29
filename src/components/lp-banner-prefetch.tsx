"use client";

import { useEffect } from "react";

/**
 * Warms the browser cache with every company drawer banner (~24 KB WebP each)
 * once the Investments grid is idle, so the panel opens with its image decoded.
 */
export function LpBannerPrefetch({ urls }: { urls: string[] }) {
  useEffect(() => {
    const kept: HTMLImageElement[] = [];
    const run = () => {
      for (const url of urls) {
        const image = new Image();
        image.decoding = "async";
        image.src = url;
        image.decode?.().catch(() => {});
        kept.push(image);
      }
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(run, { timeout: 1500 })
      : window.setTimeout(run, 300);
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle as number);
      else window.clearTimeout(idle as number);
      kept.length = 0;
    };
  }, [urls]);
  return null;
}
