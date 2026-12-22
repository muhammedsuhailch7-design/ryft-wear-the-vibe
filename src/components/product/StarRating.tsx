import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

/** Read-only stars. `value` may be fractional (4.5 fills four and a half stars). */
export function StarRating({ value, size = "size-4", className }: { value: number; size?: string; className?: string }) {
  const clamped = Math.max(0, Math.min(5, value));
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${clamped.toFixed(1)} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, clamped - i));
        return (
          <span key={i} className={cn("relative inline-block", size)} aria-hidden>
            <Star className={cn("absolute inset-0 text-muted-foreground/40", size)} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={cn("fill-amber-500 text-amber-500", size)} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
