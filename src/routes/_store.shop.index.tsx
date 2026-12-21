import { createFileRoute } from "@tanstack/react-router";
import { ShopListing } from "@/components/shop/ShopListing";

type ShopSearch = { q?: string };

export const Route = createFileRoute("/_store/shop/")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): ShopSearch => ({
    q: typeof search.q === "string" && search.q.trim() ? search.q : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Shop all accessories — RYFT" },
      { name: "description", content: "Browse every belt, cap, wallet and chain at Ryft. Filter by colour, material, size and price." },
      { property: "og:title", content: "Shop all accessories — RYFT" },
      { property: "og:description", content: "Belts, caps, wallets and chains from Ryft, Thalassery." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopIndex,
});

function ShopIndex() {
  const { q } = Route.useSearch();
  return <ShopListing key={q ?? "all"} q={q} />;
}
