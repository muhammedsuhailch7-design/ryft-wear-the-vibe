import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const { rows, summary, fetchSalesReport } = vi.hoisted(() => {
const rows = [
  { id: "RYFT-AAA1", createdAt: "2026-12-21T10:00:00Z", customer: "Asha K", phone: "9876543210", itemCount: 2, payment: "cod", paymentState: "cod_collected", status: "Delivered", delivery: "standard", subtotal: 1000, discount: 0, shipping: 0, total: 1000, coupon: "", refunded: 300, returnState: "received", test: false },
  { id: "RYFT-BBB2", createdAt: "2026-12-22T09:00:00Z", customer: "Ravi", phone: "9123456780", itemCount: 1, payment: "razorpay", paymentState: "paid", status: "Placed", delivery: "express", subtotal: 500, discount: 50, shipping: 149, total: 599, coupon: "VIBE10", refunded: 0, returnState: "none", test: false },
];
const summary = { orders: 52, saleOrders: 50, cancelledOrders: 2, pendingPaymentOrders: 0, subtotal: 9000, discounts: 500, shipping: 800, sales: 9300, refunds: 300, netSales: 9000, cashIn: 7000, netCash: 6700, codToCollect: 2300, openReturns: 1 };
const fetchSalesReport = vi.fn(async (..._args: unknown[]) => ({ summary, rows }));
return { rows, summary, fetchSalesReport };
});

vi.mock("@/lib/sales-report", async (orig) => ({ ...(await orig<typeof import("@/lib/sales-report")>()), fetchSalesReport }));

import { Route } from "@/routes/admin.sales";

describe("sales report page", () => {
  it("shows totals, rows, paging, and asks the database with the chosen filters", async () => {
    const Page = Route.options.component as () => ReactElement;
    render(<Page />);
    await waitFor(() => expect(screen.getByText("RYFT-AAA1")).toBeInTheDocument());
    expect(screen.getByText("Net sales").nextSibling?.textContent).toContain("9,000");
    expect(screen.getByText("COD to collect", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText(/Showing 1–2 of 52/)).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();

    fetchSalesReport.mockClear();
    fireEvent.change(screen.getByLabelText("Payment type"), { target: { value: "cod" } });
    await waitFor(() => expect(fetchSalesReport).toHaveBeenCalled());
    const [filters, page, size] = fetchSalesReport.mock.calls.at(-1) as unknown as [{ payment: string }, number, number];
    expect(filters.payment).toBe("cod");
    expect([page, size]).toEqual([0, 25]);

    fireEvent.click(screen.getByLabelText("Next page"));
    await waitFor(() => expect((fetchSalesReport.mock.calls.at(-1) as unknown as [unknown, number])[1]).toBe(1));
  });
});
