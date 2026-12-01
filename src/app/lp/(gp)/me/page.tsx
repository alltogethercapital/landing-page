import { redirect } from "next/navigation";

// Old per-LP URL: My position now lives in the one portal at /lp?view=me.
export default async function LpMeRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams({ view: "me" });
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string" && key !== "view") params.set(key, value);
  }
  redirect(`/lp?${params.toString()}`);
}
