import { notFound } from "next/navigation";
import { e2eAuthEnabled, hasE2eSession } from "@/lib/lp-e2e";
import { E2eViewAsPreview } from "./preview";

export const dynamic = "force-dynamic";

/** Local Playwright preview of the staff view-as picker. 404 in production. */
export default async function E2eViewAsPage() {
  if (!e2eAuthEnabled() || !(await hasE2eSession())) notFound();
  return <E2eViewAsPreview />;
}
