import { Truck } from "lucide-react";
import { formatINR } from "@/lib/pricing";
import { useShippingRules } from "@/lib/shipping-rules";

export function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const threshold = useShippingRules().freeShippingThreshold;
  const remaining = Math.max(0, threshold + 1 - subtotal);
  const pct = Math.min(100, (subtotal / (threshold + 1)) * 100);
  return (
    <div className="rounded-sm bg-surface p-3">
      <p className="flex items-center gap-2 text-xs font-medium">
        <Truck className="size-4 shrink-0 text-secondary" />
        {remaining > 0 ? (
          <span>
            Add <strong className="text-primary">{formatINR(remaining)}</strong> more for free shipping
          </span>
        ) : (
          <span className="text-success">You've unlocked free shipping!</span>
        )}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
