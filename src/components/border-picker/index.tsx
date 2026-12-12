"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { readActivation, type PickerState } from "./state";

// The picker (and its 30 presets) is a separate chunk that only loads when
// ?borders= is in the URL or this tab already opted in.
const BorderPicker = lazy(() => import("./picker"));

export function BorderPickerGate() {
  const pathname = usePathname();
  const [initial, setInitial] = useState<PickerState | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const a = readActivation();
      if (a) setInitial((prev) => prev ?? a);
    }, 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  if (!initial) return null;
  return (
    <Suspense fallback={null}>
      <BorderPicker initial={initial} onExit={() => setInitial(null)} />
    </Suspense>
  );
}
