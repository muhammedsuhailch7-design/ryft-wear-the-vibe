import { createFileRoute, Link } from "@tanstack/react-router";
import { ShopListing } from "@/components/shop/ShopListing";
import { COLLECTIONS } from "@/data/products";
import { collectionMeta, mergeTile } from "@/lib/categories";
import { fetchPublicTiles } from "@/lib/public-catalog";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/_store/shop/$category")({
  staticData: { sitemap: true },
  // Categories are managed in the admin, so any slug is accepted here and checked in the page.
  loader: async ({ params }) => {
    const known = params.category in COLLECTIONS;
    const tile = known ? null : ((await fetchPublicTiles()).find((c) => c.slug === params.category && c.active) ?? null);
    return { collection: params.category, tile };
  },
  head: ({ loaderData }) => {
    const meta = loaderData ? collectionMeta(loaderData.collection, loaderData.tile ? [loaderData.tile] : []) ?? COLLECTIONS[loaderData.collection] : undefined;
    const title = meta ? `${meta.title} — RYFT` : "Shop — RYFT";
    const description = meta?.description ?? "Shop accessories at Ryft.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { collection, tile } = Route.useLoaderData();
  const storeTiles = useShop((s) => s.categoryTiles);
  const ready = useShop((s) => s.catalogReady);
  const tiles = mergeTile(storeTiles, tile);
  if (!collectionMeta(collection, tiles)) {
    return (
      <div className="container-page py-16 text-center">
        {ready ? (
          <>
            <h1 className="font-display-italic text-4xl text-secondary">Collection not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">We couldn&apos;t find that collection.</p>
            <Link to="/shop" className="mt-4 inline-block text-sm text-primary underline">Browse all products</Link>
          </>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">Loading…</p>
        )}
      </div>
    );
  }
  return <ShopListing key={collection} collection={collection} extraTile={tile} />;
}
