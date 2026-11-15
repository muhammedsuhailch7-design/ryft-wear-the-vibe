import type { ProductColor } from "@/data/products";
import { cn } from "@/lib/utils";

export function ColorDots({ colors, className }: { colors: ProductColor[]; className?: string }) {
  return (
    <div className={cn("flex items-center gap-1.5", className)} aria-label={`Colours: ${colors.map((c) => c.name).join(", ")}`}>
      {colors.map((c) => (
        <span
          key={c.name}
          title={c.name}
          className="size-3 rounded-full ring-1 ring-border ring-offset-1"
          style={{ backgroundColor: c.hex }}
        />
      ))}
    </div>
  );
}
