import { formatINR } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export function Price({ price, compareAt, className, large }: { price: number; compareAt?: number; className?: string; large?: boolean }) {
  const onSale = !!compareAt && compareAt > price;
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-semibold tabular-nums", large ? "text-xl" : "text-sm", onSale && "text-primary")}>
        {formatINR(price)}
      </span>
      {onSale && (
        <span className={cn("tabular-nums text-muted-foreground line-through", large ? "text-base" : "text-xs")}>
          {formatINR(compareAt!)}
        </span>
      )}
    </div>
  );
}
