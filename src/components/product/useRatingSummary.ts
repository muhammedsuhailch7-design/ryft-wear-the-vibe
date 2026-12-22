import { useEffect, useState } from "react";

import { fetchRatingSummaries } from "@/lib/reviews";

type Summary = { count: number; average: number };

/** Average and count for one product from the shared per-page-visit cache; null until loaded or if none. */
export function useRatingSummary(productId: string): Summary | null {
  const [all, setAll] = useState<Record<string, Summary> | null>(null);
  useEffect(() => {
    let active = true;
    fetchRatingSummaries().then((r) => { if (active) setAll(r); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const s = all?.[productId];
  return s && s.count > 0 ? s : null;
}
