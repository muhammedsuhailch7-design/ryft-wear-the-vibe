import { createFileRoute, notFound } from "@tanstack/react-router";
import { ShopListing } from "@/components/shop/ShopListing";
import { COLLECTIONS, type ShopCollection } from "@/data/products";

export const Route = createFileRoute("/_store/shop/$category")({
  staticData: { sitemap: true },
  loader: ({ params }) => {
    if (!(params.category in COLLECTIONS)) throw notFound();
    return { collection: params.category as ShopCollection };
  },
  head: ({ loaderData }) => {
    const meta = loaderData ? COLLECTIONS[loaderData.collection] : undefined;
    const title = meta ? `${meta.title} — RYFT` : "Collection — RYFT";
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
  const { collection } = Route.useLoaderData();
  return <ShopListing key={collection} collection={collection} />;
}
