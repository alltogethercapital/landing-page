/** Shared site loader: a thin monochrome hairline with a slow sweep. */
export function SiteLoader({
  label = "Loading",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span className={`site-loader${className ? ` ${className}` : ""}`} role="status" aria-label={label}>
      <span className="site-loader-track" aria-hidden="true" />
    </span>
  );
}
