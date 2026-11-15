import { isOnSale, MAX_PRICE, type CategorySlug, type Product } from "@/data/products";

export type SortKey = "newest" | "price-asc" | "price-desc" | "popular";

export type Filters = {
  categories: CategorySlug[];
  price: [number, number];
  colors: string[];
  materials: string[];
  sizes: string[];
  onSale: boolean;
};

export const EMPTY_FILTERS: Filters = { categories: [], price: [0, MAX_PRICE], colors: [], materials: [], sizes: [], onSale: false };

export function applyFilters(list: Product[], f: Filters, q?: string): Product[] {
  const term = q?.trim().toLowerCase();
  return list.filter((p) => {
    if (term && ![p.name, p.category, p.material, ...p.colors.map((c) => c.name)].join(" ").toLowerCase().includes(term)) return false;
    if (f.categories.length && !f.categories.includes(p.category)) return false;
    if (p.price < f.price[0] || p.price > f.price[1]) return false;
    if (f.colors.length && !p.colors.some((c) => f.colors.includes(c.name))) return false;
    if (f.materials.length && !f.materials.includes(p.material)) return false;
    if (f.sizes.length && !(p.sizes ?? []).some((s) => f.sizes.includes(s))) return false;
    if (f.onSale && !isOnSale(p)) return false;
    return true;
  });
}

export function sortProducts(list: Product[], sort: SortKey): Product[] {
  const l = [...list];
  switch (sort) {
    case "price-asc":
      return l.sort((a, b) => a.price - b.price);
    case "price-desc":
      return l.sort((a, b) => b.price - a.price);
    case "popular":
      return l.sort((a, b) => b.popularity - a.popularity);
    default:
      return l.sort((a, b) => b.addedOn.localeCompare(a.addedOn));
  }
}

export function activeFilterCount(f: Filters): number {
  return (
    f.categories.length +
    f.colors.length +
    f.materials.length +
    f.sizes.length +
    (f.onSale ? 1 : 0) +
    (f.price[0] > 0 || f.price[1] < MAX_PRICE ? 1 : 0)
  );
}
