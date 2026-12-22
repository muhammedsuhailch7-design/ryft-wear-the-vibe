import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  Link: ({ children, className }: { children: ReactNode; className?: string }) => <a href="/x" className={className}>{children}</a>,
}));

import { ProductCard } from "@/components/product/ProductCard";
import { PRODUCTS } from "@/data/products";

describe("ProductCard image", () => {
  it("is visible when the image finished loading before React attached its handler", async () => {
    // A server-rendered image can already be complete when the component mounts, so onLoad never fires.
    Object.defineProperty(HTMLImageElement.prototype, "complete", { configurable: true, get: () => true });
    const product = PRODUCTS[0]!;
    render(<ProductCard product={product} />);
    const img = await screen.findByAltText(product.name);
    expect(img.classList.contains("opacity-100")).toBe(true);
    expect(img.classList.contains("opacity-0")).toBe(false);
  });
});
