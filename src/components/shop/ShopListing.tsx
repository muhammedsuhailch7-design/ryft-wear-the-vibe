import { Link } from "@tanstack/react-router";
import { ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductCard, ProductCardSkeleton } from "@/components/product/ProductCard";
import { isOnSale, type ShopCollection } from "@/data/products";
import { collectionMeta, mergeTile } from "@/lib/categories";
import type { CategoryTile } from "@/store/shop";
import { activeFilterCount, applyFilters, EMPTY_FILTERS, sortProducts, type Filters, type SortKey } from "./filters";
import { useShop } from "@/store/shop";
import { FilterPanel } from "./FilterPanel";

const PAGE_SIZE = 8;

const SORTS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "popular", label: "Popular" },
];

export function ShopListing({ collection, q, extraTile }: { collection?: ShopCollection; q?: string; extraTile?: CategoryTile | null }) {
  const products = useShop(s => s.products);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = useState<SortKey>("newest");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const storeTiles = useShop((s) => s.categoryTiles);
  const catalogReady = useShop((s) => s.catalogReady);
  const tiles = mergeTile(storeTiles, extraTile);
  const isCategory = !!collection && tiles.some((c) => c.active && c.slug === collection);
  const meta = (collection ? collectionMeta(collection, tiles) : undefined) ?? { title: q ? `Results for “${q}”` : "Shop all", description: "Every belt, cap, wallet and chain at Ryft." };

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(t);
  }, [collection, q]);

  useEffect(() => setVisible(PAGE_SIZE), [filters, sort, collection, q]);

  const results = useMemo(
    () => sortProducts(applyFilters(products.filter(p => p.isPublished && (!collection || (collection === "new-arrivals" ? p.isNew : collection === "sale" ? isOnSale(p) : p.category === collection))), filters, q), sort),
    [products, collection, filters, sort, q],
  );
  const active = activeFilterCount(filters);
  const shown = results.slice(0, visible);

  return (
    <div className="container-page py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="size-3" />
        {collection ? (
          <>
            <Link to="/shop" className="hover:text-foreground">Shop</Link>
            <ChevronRight className="size-3" />
            <span className="text-foreground">{meta.title}</span>
          </>
        ) : (
          <span className="text-foreground">Shop</span>
        )}
      </nav>

      <header className="mb-6 md:mb-8">
        <h1 className="font-display-italic text-5xl text-secondary md:text-7xl">{meta.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{meta.description}</p>
      </header>

      <div className="sticky top-16 z-20 -mx-4 mb-6 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-y bg-background/95 px-4 py-3 backdrop-blur sm:gap-3 md:top-[72px] md:-mx-8 md:px-8 lg:static lg:mx-0 lg:grid-cols-[260px_minmax(0,1fr)_auto] lg:gap-10 lg:border-x-0 lg:bg-transparent lg:px-0">
        <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setMobileOpen(true)}>
          <SlidersHorizontal /> Filter {active > 0 && `(${active})`}
        </Button>
        <div className="hidden items-center justify-between lg:flex">
          <span className="eyebrow">Filters</span>
          {active > 0 && (
            <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="text-xs text-primary underline underline-offset-2">
              Clear all
            </button>
          )}
        </div>
        <p className="truncate text-xs text-muted-foreground" aria-live="polite">
          <strong className="text-foreground">{results.length}</strong> {results.length === 1 ? "product" : "products"}
        </p>
        <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
          <SelectTrigger className="h-9 w-[142px] rounded-sm text-xs sm:w-[190px]" aria-label="Sort products">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((s) => (
              <SelectItem key={s.value} value={s.value} className="text-xs">
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-24">
            <FilterPanel filters={filters} onChange={setFilters} hideCategory={isCategory} />
          </div>
        </aside>

        <div>
          {loading || !catalogReady ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-sm bg-surface px-6 py-16 text-center">
              <p className="font-display-italic text-3xl text-secondary">Nothing matches</p>
              <p className="text-sm text-muted-foreground">Try removing a filter or two.</p>
              <Button variant="outline" onClick={() => setFilters(EMPTY_FILTERS)}>
                <X /> Clear filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 xl:grid-cols-4">
                {shown.map((p, i) => (
                  <ProductCard key={p.id} product={p} eager={i < 4} className="animate-fade-up" />
                ))}
              </div>
              <div className="mt-12 flex flex-col items-center gap-3">
                <p className="text-xs text-muted-foreground">
                  Showing {shown.length} of {results.length}
                </p>
                <div className="h-0.5 w-48 overflow-hidden rounded-full bg-border">
                  <div className="h-full bg-secondary transition-all" style={{ width: `${(shown.length / results.length) * 100}%` }} />
                </div>
                {visible < results.length && (
                  <Button variant="outline" size="lg" className="mt-2" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                    Load more
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <Drawer open={mobileOpen} onOpenChange={setMobileOpen} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[88vh]">
          <DrawerHeader className="flex items-center justify-between border-b text-left">
            <DrawerTitle className="font-display-italic text-2xl text-secondary">Filter</DrawerTitle>
            {active > 0 && (
              <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="text-xs text-primary underline underline-offset-2">
                Clear all
              </button>
            )}
          </DrawerHeader>
          <div className="overflow-y-auto px-4">
            <FilterPanel filters={filters} onChange={setFilters} hideCategory={isCategory} />
          </div>
          <DrawerFooter className="border-t">
            <Button onClick={() => setMobileOpen(false)}>Show {results.length} results</Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
