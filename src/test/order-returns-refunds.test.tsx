import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";

import { OrderReturnsRefunds } from "@/components/admin/OrderReturnsRefunds";
import { routeTree } from "@/routeTree.gen";
import { useShop, type Order } from "@/store/shop";

const base: Order = {
  id: "RYFT-TEST1", createdAt: "2026-12-20T10:00:00Z", status: "Delivered", history: [],
  items: [{ productId: "p01", name: "Classic Leather Belt", color: "Black", size: "30", qty: 2, price: 500 }],
  subtotal: 1000, shipping: 0, discount: 0, total: 1000,
  address: { name: "A", phone: "9876543210", pincode: "682001", address: "x", city: "c", state: "s" },
  customerName: "Asha", customerPhone: "9876543210", email: "a@example.com", deliveryMethod: "standard", payment: "cod",
  etaFrom: "2026-12-23T00:00:00Z", etaTo: "2026-12-28T00:00:00Z",
};

describe("returns and refunds panel", () => {
  beforeEach(() => useShop.setState({ orders: [] }));

  it("shows what is left to refund and the recorded returns and refunds", () => {
    useShop.setState({
      orders: [{
        ...base,
        returns: [{ id: "ret-1", date: "2026-12-21T10:00:00Z", status: "requested", reason: "Wrong size", items: [{ productId: "p01", name: "Classic Leather Belt", color: "Black", size: "30", qty: 1, price: 500 }], restocked: false }],
        refunds: [{ id: "ref-1", date: "2026-12-21T11:00:00Z", amount: 300, method: "upi", reference: "UTR123" }],
      }],
    });
    render(<OrderReturnsRefunds orderId="RYFT-TEST1" />);
    expect(screen.getByText("Left to refund").nextSibling?.textContent).toContain("700");
    expect(screen.getByText(/UTR123/)).toBeInTheDocument();
    expect(screen.getByText("requested")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Received, restock" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Record refund" })).toBeEnabled();
  });

  it("does not allow a refund before the money is collected, or a return on a cancelled order", () => {
    useShop.setState({ orders: [{ ...base, status: "Placed", payment: "cod" }, { ...base, id: "RYFT-TEST2", status: "Cancelled", payment: "razorpay", paymentStatus: "paid" }] });
    const { unmount } = render(<OrderReturnsRefunds orderId="RYFT-TEST1" />);
    expect(screen.getByRole("button", { name: "Record refund" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Record return" })).toBeEnabled();
    unmount();
    render(<OrderReturnsRefunds orderId="RYFT-TEST2" />);
    expect(screen.getByRole("button", { name: "Record return" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Record refund" })).toBeEnabled();
  });
});

describe("sales report route", () => {
  it("is registered", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/admin/sales").some((m) => m.routeId === "/admin/sales")).toBe(true);
  });
});
