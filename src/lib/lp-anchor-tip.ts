export const TIP_GAP = 8;
export const TIP_VIEW_PAD = 8;

export type TipPlace = "top-right" | "top-left" | "bottom-right" | "bottom-left";

export type Box = {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
};

/** Place a tooltip above and to the right of its trigger, flipping on overflow. */
export function anchorTip(
  trigger: Box,
  tip: { width: number; height: number },
  viewport: { width: number; height: number },
): { left: number; top: number; place: TipPlace } {
  const canAbove = trigger.top - TIP_GAP - tip.height >= TIP_VIEW_PAD;
  const canRight = trigger.right - 4 + tip.width <= viewport.width - TIP_VIEW_PAD;
  const vertical: "top" | "bottom" = canAbove ? "top" : "bottom";
  const horizontal: "right" | "left" = canRight ? "right" : "left";

  let top = vertical === "top" ? trigger.top - tip.height - TIP_GAP : trigger.bottom + TIP_GAP;
  let left = horizontal === "right" ? trigger.right - 4 : trigger.left - tip.width + 4;

  const maxLeft = Math.max(TIP_VIEW_PAD, viewport.width - tip.width - TIP_VIEW_PAD);
  const maxTop = Math.max(TIP_VIEW_PAD, viewport.height - tip.height - TIP_VIEW_PAD);
  left = Math.min(Math.max(left, TIP_VIEW_PAD), maxLeft);
  top = Math.min(Math.max(top, TIP_VIEW_PAD), maxTop);

  return { left, top, place: `${vertical}-${horizontal}` };
}

export function placeTipElement(trigger: HTMLElement, tip: HTMLElement) {
  const size = { width: tip.offsetWidth, height: tip.offsetHeight };
  if (size.width === 0 || size.height === 0) return false;
  const { left, top, place } = anchorTip(trigger.getBoundingClientRect(), size, {
    width: window.innerWidth,
    height: window.innerHeight,
  });
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
  tip.dataset.place = place;
  tip.dataset.open = "true";
  return true;
}
