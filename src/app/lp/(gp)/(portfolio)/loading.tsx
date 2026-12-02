import { LpPageLoading } from "@/components/lp-spinner";

// Prefetched with the layout, so a tab click swaps to this instantly while the page's
// data loads. The sidebar stays mounted; only the content region shows the spinner.
// (Not on investments/[id]: there a missing company must still answer with a real 404.)
export default function LpLoading() {
  return <LpPageLoading />;
}
