import { describe, expect, it, vi } from "vitest";

const { row } = vi.hoisted(() => ({ row: { current: null as null | { name: string; price: number; stock: number; published: boolean } } }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row.current, error: null }) }) }) }) },
}));

import { Route } from "@/routes/_store.product.$slug";

const load = (slug: string) => (Route.options.loader as unknown as (a: { params: { slug: string } }) => Promise<{ product: { price: number; name: string } | null; stock: number | null }>)({ params: { slug } });

describe("product page loader", () => {
  it("uses the live price and stock instead of the bundled price", async () => {
    row.current = { name: "Classic Leather Belt", price: 1499, stock: 7, published: true };
    const r = await load("classic-leather-belt");
    expect(r.product?.price).toBe(1499);
    expect(r.stock).toBe(7);
  });
  it("falls back to the bundled product when the database has nothing", async () => {
    row.current = null;
    const r = await load("classic-leather-belt");
    expect(r.product?.price).toBe(1299);
    expect(r.stock).toBeNull();
  });
});
