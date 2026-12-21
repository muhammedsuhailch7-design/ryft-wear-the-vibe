import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import { COLLECTIONS, PRODUCTS } from "@/data/products";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML, type SitemapEntry } from "@/lib/sitemap";

const BASE_URL = "https://ryft.co.in";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        // These are the same code-backed collections used by the public route loaders.
        // Local admin edits are not a public catalog source.
        const productRouteId = "/_store/product/$slug";
        if (isSitemapRouteIncluded(router.routesById[productRouteId])) {
          for (const product of PRODUCTS) {
            const location = router.buildLocation({ to: "/product/$slug", params: { slug: product.slug }, search: () => ({}), hash: "" });
            const path = sitemapPathForLocation(router, location, productRouteId);
            if (path) entries.push({ path });
          }
        }
        const collectionRouteId = "/_store/shop/$category";
        if (isSitemapRouteIncluded(router.routesById[collectionRouteId])) {
          for (const category of Object.keys(COLLECTIONS)) {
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
