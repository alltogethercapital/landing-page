import "./lp-spinner.css";

/**
 * The one portal loader: a thin hairline ring, muted ink, slow quarter-arc turn.
 * Fixed size, so the region it fills never jumps when the data lands.
 */
export function LpSpinner({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <span className={`lp-spinner${className ? ` ${className}` : ""}`} role="status" aria-label={label}>
      {/* SVG, not a CSS border: the portal zeroes border widths and draws hairlines itself. */}
      <svg className="lp-spinner-ring" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
        <circle className="lp-spinner-track" cx="9" cy="9" r="8.5" />
        <circle className="lp-spinner-arc" cx="9" cy="9" r="8.5" />
      </svg>
    </span>
  );
}

/** Page-level fallback: fills the portal content area under the sidebar. */
export function LpPageLoading({ label = "Loading" }: { label?: string }) {
  return (
    <section className="lp-portal-shell lp-page-loading" aria-busy="true">
      <LpSpinner label={label} />
    </section>
  );
}
