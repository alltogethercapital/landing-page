/** Shared Performance-style column header row for list-based tables. */
export function MscTableHead({
  columns,
  className,
}: {
  columns: Array<{
    label: string;
    align?: "start" | "end";
    className?: string;
  }>;
  className?: string;
}) {
  return (
    <div
      className={["msc-table-head", className].filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      {columns.map((column, index) => (
        <span
          key={`${column.label}-${index}`}
          className={[
            column.align === "end" ? "is-number" : undefined,
            column.className,
          ].filter(Boolean).join(" ") || undefined}
        >
          {column.label}
        </span>
      ))}
    </div>
  );
}
