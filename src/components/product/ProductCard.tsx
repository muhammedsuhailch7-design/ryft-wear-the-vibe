import { Link } from "@tanstack/react-router";
import { Heart, ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { discountPercent, isOnSale, type Product } from "@/data/products";
import { useShop } from "@/store/shop";
import { cn } from "@/lib/utils";
import { safeImageUrl } from "@/lib/placeholder";
import { ColorDots } from "./ColorDots";
import { Price } from "./Price";
import { StarRating } from "./StarRating";
import { useRatingSummary } from "./useRatingSummary";

export function ProductCard({ product, className, eager }: { product: Product; className?: string; eager?: boolean }) {
  const isFav = useShop((s) => s.favorites.includes(product.id));
  const toggleFavorite = useShop((s) => s.toggleFavorite);
  const addToCart = useShop((s) => s.addToCart);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  // The server-rendered image can finish loading before React attaches onLoad, so the event is
  // missed and the card stays blank. Check the image's state once the page is interactive.
  useEffect(() => {
    if (imgRef.current?.complete) setLoaded(true);
  }, []);
  const sale = isOnSale(product);
  const rating = useRatingSummary(product.id);

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-surface">
        <Link to="/product/$slug" params={{ slug: product.slug }} aria-label={product.name} className="block size-full">
          {!loaded && <Skeleton className="absolute inset-0 rounded-none" />}
          <img
            ref={imgRef}
            src={safeImageUrl(product.images?.[0], product.name, 896, 1152)}
            alt={product.name}
            width={896}
            height={1152}
            loading={eager ? "eager" : "lazy"}
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(true)}
            className={cn(
              "absolute inset-0 size-full object-cover transition-all duration-500 group-hover:scale-[1.03] md:group-hover:opacity-0",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
          <img
            src={safeImageUrl(product.images?.[1] || product.images?.[0], product.name, 896, 1152)}
            alt=""
            aria-hidden
            width={896}
            height={1152}
            loading="lazy"
            className="absolute inset-0 hidden size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:block"
          />
        </Link>

        <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1">
          {product.isNew && <Badge variant="new">New</Badge>}
          {product.isBestSeller && (
            <Badge variant="secondary" className="bg-secondary text-highlight font-bold border-none">
              Best Seller
            </Badge>
          )}
          {sale && <Badge variant="sale">Sale −{discountPercent(product)}%</Badge>}
        </div>

        <Button variant="ghost" size="icon"
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={isFav ? `Remove ${product.name} from favorites` : `Add ${product.name} to favorites`}
          aria-pressed={isFav}
          className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-background/90 shadow-card transition-transform hover:scale-110"
        >
          <Heart className={cn("size-4 transition-colors", isFav ? "fill-primary text-primary" : "text-foreground")} />
        </Button>

        <div className="absolute inset-x-2 bottom-2 translate-y-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden">
          <Button className="w-full" size="sm" onClick={() => addToCart(product.id)}>
            <ShoppingBag /> Add to cart
          </Button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 pt-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            to="/product/$slug"
            params={{ slug: product.slug }}
            className="line-clamp-1 min-w-0 text-[13px] font-medium hover:text-primary"
          >
            {product.name}
          </Link>
          <Button variant="ghost" size="icon"
            type="button"
            onClick={() => addToCart(product.id)}
            aria-label={`Add ${product.name} to cart`}
            className="-mr-1 grid size-7 shrink-0 place-items-center rounded-sm text-foreground hover:bg-accent md:hidden"
          >
            <ShoppingBag className="size-4" />
          </Button>
        </div>
        {rating && (
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <StarRating value={rating.average} size="size-3" /> {rating.average.toFixed(1)} ({rating.count})
          </span>
        )}
        <Price price={product.price} compareAt={product.compareAt} />
        <ColorDots colors={product.colors} className="mt-0.5" />
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col">
      <Skeleton className="aspect-[3/4] rounded-sm" />
      <Skeleton className="mt-3 h-3.5 w-3/4" />
      <Skeleton className="mt-2 h-3.5 w-1/3" />
      <div className="mt-2 flex gap-1.5">
        <Skeleton className="size-3 rounded-full" />
        <Skeleton className="size-3 rounded-full" />
      </div>
    </div>
  );
}
