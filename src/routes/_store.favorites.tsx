import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Heart, ShoppingBag, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/product/Price";
import { useShop } from "@/store/shop";
import { discountPercent, isOnSale } from "@/data/products";
import { safeImageUrl } from "@/lib/placeholder";

export const Route = createFileRoute("/_store/favorites")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My Favorites — RYFT" },
      { name: "description", content: "View your saved items and wishlist accessories at Ryft." },
      { property: "og:title", content: "My Favorites \u2014 RYFT" },
      { property: "og:description", content: "View your saved items and wishlist accessories at Ryft." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const favorites = useShop((s) => s.favorites);
  const hydrated = useShop((s) => s.hydrated);
  const products = useShop((s) => s.products);
  const toggleFavorite = useShop((s) => s.toggleFavorite);
  const moveToCart = useShop((s) => s.moveToCart);

  const favProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <div className="container-page py-6 md:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">Favorites</span>
      </nav>

      <div className="mb-8 border-b pb-4">
        <h1 className="font-display-italic text-4xl text-secondary md:text-6xl">
          My Favorites
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {favProducts.length} {favProducts.length === 1 ? "item" : "items"} saved to your wishlist
        </p>
      </div>

      {!hydrated ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[3/4] animate-pulse rounded-sm bg-surface" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-surface" />
            </div>
          ))}
        </div>
      ) : favProducts.length === 0 ? (
        <div className="py-16 text-center">
          <div className="mx-auto grid size-20 place-items-center rounded-full bg-surface">
            <Heart className="size-9 text-muted-foreground" />
          </div>
          <h2 className="mt-5 font-display-italic text-3xl text-secondary">
            Your favorites list is empty
          </h2>
          <p className="mt-2 text-sm text-muted-foreground max-w-sm mx-auto">
            Save pieces you love by tapping the heart icon on any product card while browsing.
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <Link to="/shop">Continue Shopping</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {favProducts.map((p) => {
            const sale = isOnSale(p);
            return (
              <article key={p.id} className="group relative flex min-w-0 flex-col rounded-sm">
                <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-surface">
                  <Link to="/product/$slug" params={{ slug: p.slug }} className="block size-full">
                    <img
                      src={safeImageUrl(p.images[0], p.name, 896, 1152)}
                      alt={p.name}
                      width={896}
                      height={1152}
                      loading="lazy"
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>

                  <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
                    {p.isNew && <Badge variant="new">New</Badge>}
                    {sale && <Badge variant="sale">Sale −{discountPercent(p)}%</Badge>}
                  </div>

                  {/* Remove from favorites */}
                  <button
                    type="button"
                    onClick={() => toggleFavorite(p.id)}
                    aria-label={`Remove ${p.name} from favorites`}
                    className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-background/90 text-primary shadow-sm transition-transform hover:scale-110"
                  >
                    <Heart className="size-4 fill-primary text-primary" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col gap-1.5 pt-3">
                  <Link
                    to="/product/$slug"
                    params={{ slug: p.slug }}
                    className="line-clamp-1 min-w-0 text-sm font-medium hover:text-primary transition-colors"
                  >
                    {p.name}
                  </Link>
                  <Price price={p.price} compareAt={p.compareAt} />
                  <p className="text-xs text-muted-foreground">{p.material}</p>

                  <div className="mt-3 flex items-center gap-1.5 sm:gap-2">
                    <Button
                      size="sm"
                      onClick={() => moveToCart(p.id)}
                      className="min-w-0 flex-1 px-2 text-[11px] font-semibold sm:px-3 sm:text-xs"
                    >
                      <ShoppingBag className="size-3.5 shrink-0" />
                      <span className="truncate">Move to Cart</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleFavorite(p.id)}
                      className="shrink-0 px-2 text-muted-foreground hover:text-destructive sm:px-2.5"
                      aria-label="Remove"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
