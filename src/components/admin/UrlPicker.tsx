import { useId } from "react";
import { Link2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useShop } from "@/store/shop";

export interface UrlPickerProps {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export function UrlPicker({
  id: propId,
  value,
  onChange,
  placeholder = "Select or type URL (e.g. /shop/caps)",
  className,
}: UrlPickerProps) {
  const generatedId = useId();
  const inputId = propId || `url-picker-${generatedId}`;
  const datalistId = `datalist-${generatedId}`;

  const categoryTiles = useShop((s) => s.categoryTiles);

  // Suggested URL options
  const PRESET_OPTIONS = [
    { label: "🛍️ Shop — All Accessories", value: "/shop" },
    { label: "🔥 New Arrivals Drop", value: "/shop/new-arrivals" },
    { label: "🏷️ Sale & Discounts", value: "/shop/sale" },
    ...categoryTiles.map((c) => ({
      label: `📦 Category: ${c.name}`,
      value: `/shop/${c.slug}`,
    })),
    { label: "ℹ️ About RYFT (Thalassery)", value: "/about" },
    { label: "🚚 Shipping & Courier Info", value: "/shipping-returns" },
    { label: "❤️ Customer Favorites", value: "/favorites" },
    { label: "👤 Customer Profile / Orders", value: "/profile" },
  ];

  return (
    <div className={`space-y-1.5 ${className || ""}`}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            id={inputId}
            list={datalistId}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="h-9 pr-8 text-xs font-mono"
          />
          <Link2 className="absolute right-2.5 top-2.5 size-4 text-muted-foreground pointer-events-none opacity-60" />
        </div>

        {/* Quick Suggestion Dropdown */}
        <select
          aria-label="Quick Link Suggestions"
          value={PRESET_OPTIONS.some((o) => o.value === value) ? value : ""}
          onChange={(e) => {
            if (e.target.value) {
              onChange(e.target.value);
            }
          }}
          className="h-9 rounded-md border border-input bg-surface px-2.5 text-xs text-secondary font-medium cursor-pointer max-w-[150px] sm:max-w-[180px] truncate focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">⚡ Suggestion...</option>
          <optgroup label="Storefront">
            <option value="/shop">All Products (/shop)</option>
            <option value="/shop/new-arrivals">New Arrivals (/shop/new-arrivals)</option>
            <option value="/shop/sale">Sale (/shop/sale)</option>
          </optgroup>
          <optgroup label="Categories">
            {categoryTiles.map((c) => (
              <option key={c.id} value={`/shop/${c.slug}`}>
                {c.name} (/shop/{c.slug})
              </option>
            ))}
          </optgroup>
          <optgroup label="Store Pages">
            <option value="/about">About Ryft (/about)</option>
            <option value="/shipping-returns">Shipping & Returns (/shipping-returns)</option>
            <option value="/favorites">Favorites (/favorites)</option>
          </optgroup>
        </select>
      </div>

      {/* Datalist for native inline autocomplete while typing */}
      <datalist id={datalistId}>
        {PRESET_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </datalist>

      {/* Helper label indicating active target */}
      {value && (
        <p className="text-[10px] text-muted-foreground truncate">
          Destination:{" "}
          <span className="font-semibold text-secondary">
            {PRESET_OPTIONS.find((o) => o.value === value)?.label || value}
          </span>
        </p>
      )}
    </div>
  );
}
