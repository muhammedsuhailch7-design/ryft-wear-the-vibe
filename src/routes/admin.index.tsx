import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useShop, type OrderStatus } from "@/store/shop";
import { formatINR, formatDate } from "@/lib/pricing";
import { EMPTY_SALES_FILTERS, fetchSalesReport, type SalesSummary } from "@/lib/sales-report";

export const Route = createFileRoute("/admin/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Store Overview — RYFT Admin" }, { name: "description", content: "RYFT store overview and order activity." }, { property: "og:title", content: "Store Overview — RYFT Admin" }, { property: "og:description", content: "RYFT store overview and order activity." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AdminDashboardIndex,
});

function AdminDashboardIndex() {
  const orders = useShop((s) => s.orders);
  const products = useShop((s) => s.products);
  const categories = useShop((s) => s.categoryTiles);

  // Totals come from the database so they cover every order and leave out cancelled, unpaid and test orders.
  const [sales, setSales] = useState<SalesSummary | null>(null);
  useEffect(() => {
    let active = true;
    fetchSalesReport(EMPTY_SALES_FILTERS, 0, 0)
      .then((r) => { if (active) setSales(r.summary); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  const pendingOrders = orders.filter((o) => ["Placed", "Packed"].includes(o.status));
  const shippedOrders = orders.filter((o) => ["Shipped", "Out for delivery"].includes(o.status));
  const lowStockProducts = products.filter((p) => p.stock <= 5);

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "Delivered":
        return "bg-emerald-100 text-emerald-800";
      case "Out for delivery":
        return "bg-blue-100 text-blue-800";
      case "Shipped":
        return "bg-indigo-100 text-indigo-800";
      case "Packed":
        return "bg-amber-100 text-amber-800";
      case "Placed":
        return "bg-secondary/10 text-secondary";
      case "Cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-surface text-foreground";
    }
  };

  return (
    <div className="p-5 md:p-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Store Overview
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time analytics and operations for Ryft Thalassery.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/admin/products">
              <Plus className="size-3.5" /> Add Product
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/homepage">
              <Layers className="size-3.5" /> Edit Homepage
            </Link>
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-sm border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="eyebrow text-xs">Total Sales</span>
            <TrendingUp className="size-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display-italic text-3xl md:text-4xl text-secondary">
            {sales ? formatINR(sales.netSales) : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {sales
              ? `Net of refunds · received ${formatINR(sales.netCash)} · COD to collect ${formatINR(sales.codToCollect)}`
              : "Loading…"}
          </p>
          <Link to="/admin/sales" className="mt-1.5 inline-block text-[11px] font-semibold text-primary hover:underline">View sales report →</Link>
        </div>

        <div className="rounded-sm border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="eyebrow text-xs">Total Orders</span>
            <ShoppingBag className="size-4 text-primary" />
          </div>
          <p className="mt-2 font-display-italic text-3xl md:text-4xl text-secondary">
            {sales?.orders ?? orders.length}
          </p>
          <p className="mt-1 text-[11px] text-primary font-semibold">
            {pendingOrders.length} pending dispatch
          </p>
        </div>

        <div className="rounded-sm border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="eyebrow text-xs">Products</span>
            <Package className="size-4 text-secondary" />
          </div>
          <p className="mt-2 font-display-italic text-3xl md:text-4xl text-secondary">
            {products.length}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {products.filter((p) => p.isPublished).length} published · {categories.length} categories
          </p>
        </div>

        <div className="rounded-sm border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="eyebrow text-xs">In Transit</span>
            <Truck className="size-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-display-italic text-3xl md:text-4xl text-secondary">
            {shippedOrders.length}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">Active courier tracking</p>
        </div>
      </div>

      {/* Main Grid: Recent Orders & Quick Alerts */}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Recent Orders */}
        <div className="rounded-sm border bg-card shadow-sm">
          <div className="flex items-center justify-between p-5 border-b">
            <div>
              <h2 className="font-display-italic text-2xl text-secondary">Recent Orders</h2>
              <p className="text-xs text-muted-foreground">Latest customer purchases</p>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/orders">
                View all <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface text-muted-foreground uppercase tracking-wider text-[10px] border-b">
                <tr>
                  <th className="p-3.5">Order</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Items</th>
                  <th className="p-3.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id} className="hover:bg-surface/50">
                    <td className="p-3.5 font-mono font-bold text-secondary">
                      <Link to="/admin/orders" className="hover:underline">
                        #{o.id}
                      </Link>
                    </td>
                    <td className="p-3.5">
                      <p className="font-medium text-foreground">{o.customerName}</p>
                      <p className="text-[10px] text-muted-foreground">{o.address.city}, {o.address.state}</p>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-muted-foreground">
                      {o.items.length} {o.items.length === 1 ? "item" : "items"}
                    </td>
                    <td className="p-3.5 text-right font-bold text-foreground tabular-nums">
                      {formatINR(o.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Operations & Inventory Alerts */}
        <div className="space-y-6">
          {/* Quick Operations Box */}
          <div className="rounded-sm border bg-card p-5 shadow-sm space-y-3">
            <h3 className="font-display-italic text-2xl text-secondary">Quick Shortcuts</h3>
            <div className="grid gap-2">
              <Link
                to="/admin/homepage"
                className="flex items-center justify-between p-2.5 rounded bg-surface hover:bg-accent text-xs font-semibold"
              >
                <span>Edit Hero Banner Slides</span>
                <ArrowRight className="size-3.5" />
              </Link>
              <Link
                to="/admin/products"
                className="flex items-center justify-between p-2.5 rounded bg-surface hover:bg-accent text-xs font-semibold"
              >
                <span>Manage Product Inventory</span>
                <ArrowRight className="size-3.5" />
              </Link>
              <Link
                to="/admin/orders"
                className="flex items-center justify-between p-2.5 rounded bg-surface hover:bg-accent text-xs font-semibold"
              >
                <span>Update Courier Tracking IDs</span>
                <ArrowRight className="size-3.5" />
              </Link>
              <Link
                to="/admin/coupons"
                className="flex items-center justify-between p-2.5 rounded bg-surface hover:bg-accent text-xs font-semibold"
              >
                <span>Create Festive Promo Codes</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* Low Stock Warning */}
          <div className="rounded-sm border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-2 text-amber-700">
              <AlertCircle className="size-4" />
              <h3 className="font-bold text-sm">Low Stock Alert</h3>
            </div>
            {lowStockProducts.length === 0 ? (
              <p className="text-xs text-muted-foreground">All accessory stock levels are healthy.</p>
            ) : (
              <div className="space-y-2 mt-2">
                {lowStockProducts.map((p) => (
                  <div key={p.id} className="flex justify-between items-center text-xs p-2 rounded bg-amber-50">
                    <span className="font-medium text-amber-900">{p.name}</span>
                    <span className="font-bold text-red-700">{p.stock} left</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
