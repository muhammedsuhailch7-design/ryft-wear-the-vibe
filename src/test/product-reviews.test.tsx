import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const base = { counts: { "1": 0, "2": 0, "3": 0, "4": 1, "5": 1 }, count: 2, average: 4.5 };
const best = { id: "b1", rating: 5, title: "Love it", body: "Detailed text about the fit", author: "Dev M.", createdAt: "2026-12-20T10:00:00Z", pinned: false, verified: true, isBest: true };
const other = { id: "o1", rating: 4, title: "Good", body: "", author: "Sana A.", createdAt: "2026-12-19T10:00:00Z", pinned: false, verified: true };

const { fetchProductReviews, fetchMyReview } = vi.hoisted(() => ({
  fetchProductReviews: vi.fn(async (..._a: unknown[]) => ({ summary: base, best, total: 2, rows: [best, other] })),
  fetchMyReview: vi.fn(async (..._a: unknown[]) => ({ eligible: false, review: null })),
}));
vi.mock("@/lib/reviews", async (orig) => ({ ...(await orig<typeof import("@/lib/reviews")>()), fetchProductReviews, fetchMyReview }));

import { ProductReviews } from "@/components/product/ProductReviews";
import { EMPTY_REVIEW_SUMMARY } from "@/lib/reviews";
import { useShop } from "@/store/shop";

describe("ProductReviews", () => {
  beforeEach(() => { fetchProductReviews.mockClear(); useShop.setState({ user: null } as never); });

  it("starts on 5-star reviews, has no heading or best-review box, and lists reviews with a verified tag", async () => {
    render(<ProductReviews productId="p01" productName="Belt" />);
    await waitFor(() => expect(screen.getByText("Sana A.")).toBeInTheDocument());
    expect((fetchProductReviews.mock.calls[0] as unknown as [string, { rating: number }])[1].rating).toBe(5);
    expect(screen.getByRole("button", { name: "5★ (1)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("4.5")).toBeInTheDocument();
    expect(screen.getByText("2 reviews")).toBeInTheDocument();
    expect(screen.queryByText("Best review")).not.toBeInTheDocument();
    expect(screen.queryByText("What buyers say")).not.toBeInTheDocument();
    expect(screen.getAllByText("Verified purchase").length).toBeGreaterThan(0);
  });

  it("shows all reviews when the product has no 5-star reviews", async () => {
    fetchProductReviews.mockResolvedValueOnce({ summary: { ...base, counts: { "1": 0, "2": 0, "3": 0, "4": 2, "5": 0 }, count: 2, average: 4 }, best: null, total: 0, rows: [] } as never);
    render(<ProductReviews productId="p03" productName="Wallet" />);
    await waitFor(() => expect(fetchProductReviews.mock.calls.length).toBeGreaterThanOrEqual(2));
    expect((fetchProductReviews.mock.calls.at(-1) as unknown as [string, { rating: number | null }])[1].rating).toBeNull();
  });

  it("asks for the chosen star level when a star filter is clicked", async () => {
    render(<ProductReviews productId="p01" productName="Belt" />);
    await waitFor(() => expect(screen.getByText("Sana A.")).toBeInTheDocument());
    fetchProductReviews.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "4★ (1)" }));
    await waitFor(() => expect(fetchProductReviews).toHaveBeenCalled());
    expect((fetchProductReviews.mock.calls.at(-1) as unknown as [string, { rating: number }])[1].rating).toBe(4);
  });

  it("shows an empty state without a best review when there are no reviews", async () => {
    fetchProductReviews.mockResolvedValueOnce({ summary: EMPTY_REVIEW_SUMMARY, best: null, total: 0, rows: [] } as never);
    render(<ProductReviews productId="p02" productName="Cap" />);
    await waitFor(() => expect(screen.getByText(/No reviews yet/)).toBeInTheDocument());
    expect(screen.queryByText("Best review")).not.toBeInTheDocument();
  });

  it("offers Write a review only to a customer whose order was delivered", async () => {
    useShop.setState({ user: { id: "u1", role: "customer" } } as never);
    fetchMyReview.mockResolvedValueOnce({ eligible: true, review: null } as never);
    render(<ProductReviews productId="p01" productName="Belt" />);
    expect(await screen.findByRole("button", { name: "Write a review" })).toBeInTheDocument();
  });
});
