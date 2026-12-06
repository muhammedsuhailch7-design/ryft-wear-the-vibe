import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function QtyStepper({
  value,
  onChange,
  size = "md",
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  size?: "sm" | "md";
  className?: string;
}) {
  const h = size === "sm" ? "h-8" : "h-11";
  const w = size === "sm" ? "w-8" : "w-11";
  return (
    <div className={cn("inline-flex items-center rounded-sm border border-input", h, className)}>
      <Button variant="ghost" size="icon"
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        className={cn("grid place-items-center transition-colors hover:bg-accent disabled:opacity-40", w, h)}
      >
        <Minus className="size-3.5" />
      </Button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <Button variant="ghost" size="icon"
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(10, value + 1))}
        disabled={value >= 10}
        className={cn("grid place-items-center transition-colors hover:bg-accent disabled:opacity-40", w, h)}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}
