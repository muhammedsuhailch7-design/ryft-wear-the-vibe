import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";

import { routeTree } from "@/routeTree.gen";
import { couponDiscount, formatINR, shippingFee, FREE_SHIPPING_THRESHOLD } from "@/lib/pricing";

describe("App Routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it("matches root route '/'", () => {
    const matches = router.matchRoutes("/");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches shop listing '/shop'", () => {
    const matches = router.matchRoutes("/shop");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches cart page '/cart'", () => {
    const matches = router.matchRoutes("/cart");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches checkout page '/checkout'", () => {
    const matches = router.matchRoutes("/checkout");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches favorites page '/favorites'", () => {
    const matches = router.matchRoutes("/favorites");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches profile page '/profile'", () => {
    const matches = router.matchRoutes("/profile");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches login page '/login'", () => {
    const matches = router.matchRoutes("/login");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches admin dashboard '/admin'", () => {
    const matches = router.matchRoutes("/admin");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches admin homepage manager '/admin/homepage'", () => {
    const matches = router.matchRoutes("/admin/homepage");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches admin products '/admin/products'", () => {
    const matches = router.matchRoutes("/admin/products");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches admin orders '/admin/orders'", () => {
    const matches = router.matchRoutes("/admin/orders");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("Pricing and Courier Calculations", () => {
  it("calculates standard shipping free above ₹999", () => {
    expect(shippingFee(1299, "standard")).toBe(0);
    expect(shippingFee(999, "standard")).toBe(79);
    expect(shippingFee(1000, "standard")).toBe(0);
    expect(shippingFee(799, "standard")).toBe(79);
  });

  it("calculates express courier fee", () => {
    expect(shippingFee(1500, "express")).toBe(149);
    expect(shippingFee(500, "express")).toBe(149);
  });

  it("computes percentage coupon discount", () => {
    const coupon = { code: "VIBE10", label: "10% off", type: "percent" as const, value: 10, minSubtotal: 0 };
    expect(couponDiscount(coupon, 1000)).toBe(100);
  });

  it("computes flat coupon discount with min subtotal gate", () => {
    const coupon = { code: "RYFT100", label: "₹100 off", type: "flat" as const, value: 100, minSubtotal: 799 };
    expect(couponDiscount(coupon, 500)).toBe(0);
    expect(couponDiscount(coupon, 899)).toBe(100);
  });

  it("formats Indian Rupee currency correctly", () => {
    const formatted = formatINR(1299);
    expect(formatted).toContain("1,299");
  });
});
