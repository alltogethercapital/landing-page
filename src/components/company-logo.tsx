import Image from "next/image";
import type { CSSProperties } from "react";
import { getCompanyLogoMetrics } from "@/lib/company-logo-metrics";

type LogoSize = "mosaic" | "card" | "compact" | "detail";

type CompanyLogoProps = {
  name: string;
  src: string;
  size?: LogoSize;
  decorative?: boolean;
};

/**
 * Every company logo is a true vector SVG with a tight viewBox, so it scales
 * to any cell. It is never text, never clipped, and never truncated: the
 * artwork is sized by its own aspect ratio and shrinks (never crops) to fit.
 */
export function CompanyLogo({ name, src, size = "mosaic", decorative = false }: CompanyLogoProps) {
  const metric = getCompanyLogoMetrics(src);
  if (!metric) throw new Error(`Missing logo metrics for ${name}: ${src}`);

  // Equal optical area across the grid: wide wordmarks get less height than
  // squarer marks, and no logo exceeds a 132px width at the base scale.
  const { aspect } = metric;
  // Squat lockups may use up to 56px of height (equal-area would already be
  // ~49px for a near-square mark); CSS max-height keeps them inside the cell.
  const height = Math.min(56, Math.sqrt(3000 / aspect)) * metric.opticalBoost;
  const width = Math.min(132, height * aspect);
  const style = {
    "--logo-optical-width": `${width.toFixed(2)}px`,
    "--logo-compact-width": `${Math.min(46, 24 * aspect).toFixed(2)}px`,
    "--logo-aspect": aspect,
  } as CSSProperties;

  return (
    <span
      className={`company-logo company-logo--${size}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      data-logo-name={name}
      data-logo-kind="svg"
      data-logo-tone={metric.tone}
      data-logo-chroma={metric.chroma}
    >
      <span className="company-logo-artwork" style={style}>
        <Image
          src={src}
          alt=""
          width={Math.round(metric.width)}
          height={Math.round(metric.height)}
          unoptimized
          className="company-logo-image"
        />
      </span>
    </span>
  );
}
