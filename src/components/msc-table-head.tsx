import { LpTip } from "@/components/lp-tip";

/** Shared Performance-style column header row for list-based tables. */
export function MscTableHead({
  columns,
  className,
}: {
  columns: Array<{
    label: string;
    align?: "start" | "end";
    className?: string;
    description?: string;
  }>;
  className?: string;
}) {
  const hasTips = columns.some((column) => column.description);
  return (
    <div
      className={["msc-table-head", className].filter(Boolean).join(" ")}
      aria-hidden={hasTips ? undefined : "true"}
    >
      {columns.map((column, index) => (
        <span
          key={`${column.label}-${index}`}
          className={[
            column.align === "end" ? "is-number" : undefined,
            column.className,
          ].filter(Boolean).join(" ") || undefined}
        >
          {column.description ? (
            <LpTip label={`${column.label} column`} text={column.description}>
              {column.label}
            </LpTip>
          ) : (
            column.label
          )}
        </span>
      ))}
    </div>
  );
}
