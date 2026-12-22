import { Check } from "lucide-react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ALL_COLORS, ALL_MATERIALS, ALL_SIZES, MAX_PRICE, type CategorySlug } from "@/data/products";
import { useShop } from "@/store/shop";
import { formatINR } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { Filters } from "./filters";

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

export function FilterPanel({
  filters,
  onChange,
  hideCategory,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
  hideCategory?: boolean;
}) {
  const categoryTiles = useShop((s) => s.categoryTiles);
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  const trigger = "py-4 text-[12px] font-semibold uppercase tracking-[0.14em] hover:no-underline";

  return (
    <div>
      <div className="flex items-center justify-between border-b py-4">
        <Label htmlFor="on-sale" className="text-[12px] font-semibold uppercase tracking-[0.14em]">
          On sale only
        </Label>
        <Switch id="on-sale" checked={filters.onSale} onCheckedChange={(v) => set({ onSale: v })} />
      </div>
      <Accordion type="multiple" defaultValue={["category", "price", "colour"]}>
        {!hideCategory && (
          <AccordionItem value="category">
            <AccordionTrigger className={trigger}>Category</AccordionTrigger>
            <AccordionContent className="space-y-3 pb-4">
              {categoryTiles.filter((c) => c.active).map((c) => (
                <label key={c.slug} className="flex cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={filters.categories.includes(c.slug)}
                    onCheckedChange={() => set({ categories: toggle<CategorySlug>(filters.categories, c.slug) })}
                  />
                  {c.name}
                </label>
              ))}
            </AccordionContent>
          </AccordionItem>
        )}
        <AccordionItem value="price">
          <AccordionTrigger className={trigger}>Price</AccordionTrigger>
          <AccordionContent className="px-1 pb-5">
            <Slider
              min={0}
              max={MAX_PRICE}
              step={50}
              value={filters.price}
              onValueChange={(v) => set({ price: [v[0], v[1]] as [number, number] })}
            />
            <div className="mt-2 flex justify-between text-xs font-medium tabular-nums text-muted-foreground">
              <span>{formatINR(filters.price[0])}</span>
              <span>{formatINR(filters.price[1])}</span>
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="colour">
          <AccordionTrigger className={trigger}>Colour</AccordionTrigger>
          <AccordionContent className="pb-4">
            <div className="grid grid-cols-4 gap-3">
              {ALL_COLORS.map((c) => {
                const on = filters.colors.includes(c.name);
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => set({ colors: toggle(filters.colors, c.name) })}
                    aria-pressed={on}
                    className="flex flex-col items-center gap-1.5 text-[11px]"
                  >
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-full ring-1 ring-border ring-offset-2 transition",
                        on && "ring-2 ring-secondary",
                      )}
                      style={{ backgroundColor: c.hex }}
                    >
                      {on && <Check className="size-4 text-background mix-blend-difference" />}
                    </span>
                    {c.name}
                  </button>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="material">
          <AccordionTrigger className={trigger}>Material</AccordionTrigger>
          <AccordionContent className="space-y-3 pb-4">
            {ALL_MATERIALS.map((m) => (
              <label key={m} className="flex cursor-pointer items-center gap-3 text-sm">
                <Checkbox checked={filters.materials.includes(m)} onCheckedChange={() => set({ materials: toggle(filters.materials, m) })} />
                {m}
              </label>
            ))}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="size">
          <AccordionTrigger className={trigger}>Size</AccordionTrigger>
          <AccordionContent className="pb-4">
            <div className="flex flex-wrap gap-2">
              {ALL_SIZES.map((s) => {
                const on = filters.sizes.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set({ sizes: toggle(filters.sizes, s) })}
                    className={cn(
                      "h-9 min-w-11 rounded-sm border px-3 text-xs font-medium transition",
                      on ? "border-secondary bg-secondary text-secondary-foreground" : "hover:border-secondary",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
