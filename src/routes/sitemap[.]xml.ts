import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { COLLECTIONS, PRODUCTS } from "@/data/products";
import { fetchPublicSlugs } from "@/lib/public-catalog";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";

const BASE_URL = "https://ryft.co.in";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        // Bundled pages plus whatever the admin has published to the database.
        const published = await fetchPublicSlugs();
        const productRouteId = "/_store/product/$slug";
        if (isSitemapRouteIncluded(router.routesById[productRouteId])) {
          for (const slug of new Set([...PRODUCTS.map((p) => p.slug), ...published.products])) {
            const location = router.buildLocation({ to: "/product/$slug", params: { slug }, search: () => ({}), hash: "" });
            const path = sitemapPathForLocation(router, location, productRouteId);
            if (path) entries.push({ path });
          }
        }
        const collectionRouteId = "/_store/shop/$category";
        if (isSitemapRouteIncluded(router.routesById[collectionRouteId])) {
          for (const category of new Set([...Object.keys(COLLECTIONS), ...published.categories])) {
            const location = router.buildLocation({ to: "/shop/$category", params: { category }, search: () => ({}), hash: "" });
            const path = sitemapPathForLocation(router, location, collectionRouteId);
            if (path) entries.push({ path });
          }
        }
        if (entries.length === 0) {
          return new Response("No public pages are included in the sitemap", { status: 404, headers: { "Cache-Control": "no-store" } });
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
