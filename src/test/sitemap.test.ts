import { describe, expect, it } from "vitest";
import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { isSitemapRouteIncluded, sitemapPathForLocation, sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("Sitemap visibility", () => {
  const root = createRootRoute({ staticData: { sitemap: false } });
  const home = createRoute({ getParentRoute: () => root, path: "/", staticData: { sitemap: true } });
  const shop = createRoute({ getParentRoute: () => root, path: "shop", staticData: { sitemap: true } });
  const checkout = createRoute({ getParentRoute: () => root, path: "checkout", staticData: { sitemap: false } });
  const admin = createRoute({ getParentRoute: () => root, path: "admin", staticData: { sitemap: "exclude-subtree" } });
  const child = createRoute({ getParentRoute: () => admin, path: "products", staticData: { sitemap: true } });
  const product = createRoute({ getParentRoute: () => root, path: "product/$slug", staticData: { sitemap: true } });
  const router = createRouter({ routeTree: root.addChildren([home, shop, checkout, admin.addChildren([child]), product]) });

  it("lists public static pages but not private or unresolved parameterized pages", () => {
    expect(sitemapStaticPaths(router)).toEqual(["/", "/shop"]);
  });
  it("prevents a child from overriding a private parent", () => {
    expect(isSitemapRouteIncluded(child)).toBe(false);
  });
  it("includes concrete public product destinations only when they match the selected route", () => {
    const location = router.buildLocation({ to: "/product/$slug", params: { slug: "classic-leather-belt" } });
    expect(sitemapPathForLocation(router, location, product.id)).toBe("/product/classic-leather-belt");
    expect(sitemapPathForLocation(router, location, shop.id)).toBeUndefined();
  });
  it("rejects external and traversal paths", () => {
    for (const path of ["//other.example", "/../admin", "/shop?q=private", "/%ZZ"]) {
      expect(() => sitemapXML("https://ryft.co.in", [{ path }])).toThrow("Invalid sitemap path");
    }
  });
  it("deduplicates URLs and does not invent modification dates", () => {
    const xml = sitemapXML("https://ryft.co.in", [{ path: "/shop" }, { path: "/shop" }]);
    expect(xml.match(/<loc>/g)).toHaveLength(1);
    expect(xml).toContain("https://ryft.co.in/shop");
    expect(xml).not.toContain("lastmod");
  });
});
