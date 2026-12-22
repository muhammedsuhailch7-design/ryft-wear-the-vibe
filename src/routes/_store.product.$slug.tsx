import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Heart, RotateCcw, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useState } from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { Price } from "@/components/product/Price";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductRow } from "@/components/product/ProductRow";
import { QtyStepper } from "@/components/product/QtyStepper";
import { ProductReviews } from "@/components/product/ProductReviews";
import { discountPercent, getProduct, isOnSale, type Product } from "@/data/products";
import { DELIVERY_OPTIONS, formatINR } from "@/lib/pricing";
import { useShippingRules } from "@/lib/shipping-rules";
import { cn } from "@/lib/utils";
import { fetchLiveCatalogRow, fetchPublicProduct } from "@/lib/public-catalog";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/_store/product/$slug")({
  staticData: { sitemap: true },
  loader: async ({ params }) => {
    // Products added in the admin are not bundled with the site, so an unknown slug is looked up
    // in the database here. That way the page and its title render without waiting for the browser.
    const bundled = getProduct(params.slug);
    if (bundled) {
      // Use the live price and stock from the database, so the first paint is not the bundled price.
      const live = await fetchLiveCatalogRow(bundled.id);
      return { slug: params.slug, product: live ? { ...bundled, name: live.name, price: live.price } : bundled, stock: live?.stock ?? (null as number | null) };
    }
    const found = await fetchPublicProduct(params.slug);
    return { slug: params.slug, product: found?.product ?? null, stock: found?.stock ?? null };
  },
  head: ({ loaderData }) => {
    const p = loaderData?.product;
    if (!p) return { meta: [{ title: "Product unavailable — RYFT" }, { name: "robots", content: "noindex" }] };
    // No price here: the page title is built from bundled data, so a price changed in the admin would be shown wrong.
    const title = `${p.name} | RYFT`;
    return {
      meta: [
        { title },
        { name: "description", content: p.description },
        { property: "og:title", content: title },
        { property: "og:description", content: p.description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { slug, product, stock: loadedStock } = Route.useLoaderData();
  const live = useShop((s) => s.products.find((p) => (product ? p.id === product.id : p.slug === slug)));
  const ready = useShop((s) => s.catalogReady);
  const found = live ?? product;
  if (!found) {
    return (
      <div className="container-page py-16 text-center">
        {ready ? (
          <>
            <h1 className="font-display-italic text-4xl text-secondary">Product unavailable</h1>
            <p className="mt-2 text-sm text-muted-foreground">We couldn&apos;t find that product.</p>
            <Link to="/shop" className="mt-4 inline-block text-sm text-primary underline">Browse all products</Link>
          </>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">Loading…</p>
        )}
      </div>
    );
  }
  return <ProductDetail key={found.id} product={found} stock={live?.stock ?? loadedStock ?? 0} />;
}

function ProductDetail({ product, stock }: { product: Product; stock: number }) {
  const [color, setColor] = useState(product.colors[0].name);
  const [size, setSize] = useState(product.sizes?.[0]);
  const [qty, setQty] = useState(1);
  const addToCart = useShop((s) => s.addToCart);
  const toggleFavorite = useShop((s) => s.toggleFavorite);
  const isFav = useShop((s) => s.favorites.includes(product.id));
  const rules = useShippingRules();
  const tiles = useShop((s) => s.categoryTiles);
  const storeProducts = useShop((s) => s.products);
  const category = tiles.find((c) => c.slug === product.category);

  const published = storeProducts.filter((p) => p.isPublished);
  const related = [
    ...published.filter((p) => p.category === product.category && p.id !== product.id),
    ...published.filter((p) => p.category !== product.category).sort((a, b) => b.popularity - a.popularity),
  ].slice(0, 8);

  return (
    <>
      <div className="container-page py-5 md:py-8">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="size-3" />
          <Link to="/shop/$category" params={{ category: product.category }} className="hover:text-foreground">
            {category?.name ?? product.category}
          </Link>
          <ChevronRight className="size-3" />
          <span className="truncate text-foreground">{product.name}</span>
        </nav>

        <div className="grid gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
          <ProductGallery images={product.images} name={product.name} />

          <div className="md:sticky md:top-24 md:self-start">
            <div className="flex gap-1.5">
              {product.isNew && <Badge variant="new">New</Badge>}
              {isOnSale(product) && <Badge variant="sale">{discountPercent(product)}% off</Badge>}
            </div>
            <h1 className="mt-3 font-display-italic text-4xl text-secondary md:text-5xl">{product.name}</h1>
            <p className="mt-1 text-xs uppercase tracking-[0.14em] text-muted-foreground">{product.material}</p>
            <Price price={product.price} compareAt={product.compareAt} large className="mt-4" />
            <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>

            <div className="mt-6">
              <p className="eyebrow mb-3">
                Colour: <span className="font-medium normal-case tracking-normal text-muted-foreground">{color}</span>
              </p>
              <div className="flex gap-3">
                {product.colors.map((c) => (
                  <Button variant="outline"
                    key={c.name}
                    type="button"
                    aria-label={c.name}
                    aria-pressed={color === c.name}
                    onClick={() => setColor(c.name)}
                    className={cn(
                      "size-9 rounded-full ring-offset-2 transition",
                      color === c.name ? "ring-2 ring-secondary" : "ring-1 ring-border hover:ring-secondary/50",
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {product.sizes && (
              <div className="mt-6">
                <p className="eyebrow mb-3">Size</p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <Button variant="outline"
                      key={s}
                      type="button"
                      aria-pressed={size === s}
                      onClick={() => setSize(s)}
                      className={cn(
                        "h-11 min-w-14 rounded-sm border px-4 text-sm font-medium transition",
                        size === s ? "border-secondary bg-secondary text-secondary-foreground" : "hover:border-secondary",
                      )}
                    >
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6">
              <p className="eyebrow mb-3">Quantity</p>
              <QtyStepper value={qty} onChange={setQty} />
            </div>

            <div className="mt-7 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Button size="xl" disabled={stock < qty} onClick={() => addToCart(product.id, { color, size, qty })}>
                <ShoppingBag /> {stock < qty ? "Out of stock" : "Add to cart"}
              </Button>
              <Button
                size="xl"
                variant="outline"
                onClick={() => toggleFavorite(product.id)}
                aria-pressed={isFav}
                aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                className="px-5"
              >
                <Heart className={cn(isFav && "fill-primary text-primary")} />
                <span className="hidden sm:inline">{isFav ? "Saved" : "Favorite"}</span>
              </Button>
            </div>

            <ul className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px] text-muted-foreground">
              <li className="flex flex-col items-center gap-1.5 rounded-sm bg-surface p-3"><Truck className="size-4 text-secondary" />Free over {formatINR(rules.freeShippingThreshold)}</li>
              <li className="flex flex-col items-center gap-1.5 rounded-sm bg-surface p-3"><RotateCcw className="size-4 text-secondary" />7-day returns</li>
              <li className="flex flex-col items-center gap-1.5 rounded-sm bg-surface p-3"><ShieldCheck className="size-4 text-secondary" />Secure payment</li>
            </ul>

            <Accordion type="multiple" defaultValue={["desc"]} className="mt-6 border-t">
              <AccordionItem value="desc">
                <AccordionTrigger className="text-[12px] font-semibold uppercase tracking-[0.14em] hover:no-underline">Description</AccordionTrigger>
                <AccordionContent>
                  <p className="leading-relaxed text-muted-foreground">{product.description}</p>
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
                    {product.details.map((d) => <li key={d}>{d}</li>)}
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="delivery">
                <AccordionTrigger className="text-[12px] font-semibold uppercase tracking-[0.14em] hover:no-underline">Delivery & returns</AccordionTrigger>
                <AccordionContent className="space-y-2 leading-relaxed text-muted-foreground">
                  <p>
                    <strong className="text-foreground">{DELIVERY_OPTIONS.standard.label}:</strong> {DELIVERY_OPTIONS.standard.minDays}–{DELIVERY_OPTIONS.standard.maxDays} business days, {formatINR(rules.standardShippingFee)} — free on orders above {formatINR(rules.freeShippingThreshold)}.
                  </p>
                  <p>
                    <strong className="text-foreground">{DELIVERY_OPTIONS.express.label}:</strong> {DELIVERY_OPTIONS.express.minDays}–{DELIVERY_OPTIONS.express.maxDays} business days, {formatINR(rules.expressShippingFee)}.
                  </p>
                  <p>Easy returns within 7 days of delivery for unused items in original packaging.</p>
                  <Link to="/shipping-returns" className="text-foreground underline underline-offset-2">Read the full policy</Link>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </div>

      <ProductReviews productId={product.id} productName={product.name} />

      <section className="container-page border-t py-12 md:py-16">
        <SectionHeading eyebrow="Complete the look" title="You may also like" />
        <ProductRow products={related} label="You may also like" />
      </section>
    </>
  );
}
