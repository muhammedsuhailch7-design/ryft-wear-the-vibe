import { createFileRoute } from "@tanstack/react-router";
import {
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Package,
  Search,
  Truck,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ORDER_STEPS, useShop, type Order, type OrderStatus } from "@/store/shop";
import { formatINR, formatDate } from "@/lib/pricing";
import { saveOrderProgress } from "@/lib/admin-orders";
import { loadCatalog } from "@/lib/catalog-sync";
import { OrderReturnsRefunds } from "@/components/admin/OrderReturnsRefunds";

export const Route = createFileRoute("/admin/orders")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Orders Management — RYFT Admin" },
      { name: "description", content: "Manage orders management for the RYFT fashion accessories store." },
      { property: "og:title", content: "Orders Management \u2014 RYFT Admin" },
      { property: "og:description", content: "Manage orders management for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminOrdersManager,
});

function AdminOrdersManager() {
  const shop = useShop();
  const orders = shop.orders;

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Status update fields inside dialog
  const [newStatus, setNewStatus] = useState<OrderStatus>("Placed");
  const [courierName, setCourierName] = useState("");
  const [trackingId, setTrackingId] = useState("");
  const [statusNote, setStatusNote] = useState("");

  const filtered = orders.filter((o) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q) ||
      o.customerPhone.includes(q) ||
      (o.trackingId && o.trackingId.toLowerCase().includes(q));

    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenOrder = (o: Order) => {
    setSelectedOrder(o);
    setNewStatus(o.status);
    setCourierName(o.courierName || "Blue Dart Express");
    setTrackingId(o.trackingId || `BD${Date.now().toString().slice(-8)}IN`);
    setStatusNote("");
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    shop.updateOrderStatus(
      selectedOrder.id,
      newStatus,
      courierName.trim() || undefined,
      trackingId.trim() || undefined,
      statusNote.trim() || undefined
    );

    // Refresh selected order state
    const updated = useShop.getState().orders.find((x) => x.id === selectedOrder.id);
    if (updated) setSelectedOrder(updated);

    try {
      if (!updated) throw new Error("Order not found.");
      await saveOrderProgress(updated);
      // Cancelling (or reopening) changes stock in the database, so reload it here.
      void loadCatalog().catch(() => undefined);
      toast.success(`Order #${selectedOrder.id} updated to ${newStatus}`, {
        description: `Customer will now see tracking updates under My Orders.`,
      });
    } catch (error) {
      toast.error("Could not save the order update", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  };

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
    <div className="p-5 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Order Management
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Process orders, assign couriers, input tracking IDs, and update status in real time.
          </p>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded border shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by order ID, customer name, tracking #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-44 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses ({orders.length})</SelectItem>
              {ORDER_STEPS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s} ({orders.filter((o) => o.status === s).length})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-sm border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted-foreground uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="p-3.5">Order ID</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Items</th>
                <th className="p-3.5">Courier & Tracking</th>
                <th className="p-3.5">Payment</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Total</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-muted-foreground">
                    No orders match your search criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-surface/50">
                    <td className="p-3.5 font-mono font-bold text-secondary">
                      #{o.id}
                    </td>
                    <td className="p-3.5 text-muted-foreground">
                      {formatDate(o.createdAt)}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-foreground">{o.customerName}</p>
                      <p className="text-[11px] text-muted-foreground">{o.customerPhone}</p>
                    </td>
                    <td className="p-3.5">
                      <span className="font-medium text-foreground">{o.items.length} items</span>
                    </td>
                    <td className="p-3.5">
                      {o.trackingId ? (
                        <div>
                          <p className="font-medium text-foreground">{o.courierName}</p>
                          <p className="font-mono text-[10px] text-muted-foreground">{o.trackingId}</p>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">Not assigned</span>
                      )}
                    </td>
                    <td className="p-3.5 uppercase font-semibold text-secondary">
                      {o.payment}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(o.status)}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold text-foreground tabular-nums">
                      {formatINR(o.total)}
                    </td>
                    <td className="p-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenOrder(o)}
                        className="text-xs h-7 gap-1"
                      >
                        <Eye className="size-3" /> Details
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details & Status Updater Dialog */}
      {selectedOrder && (
        <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
          <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display-italic text-2xl text-secondary">
                Order #{selectedOrder.id}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              {/* Order Status Updater Box */}
              <form onSubmit={handleUpdateStatus} className="rounded-sm border bg-surface p-4 space-y-3">
                <h3 className="font-bold text-xs uppercase text-secondary">Update Order & Courier Status</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="status-select" className="text-xs font-semibold">Order Status</Label>
                    <select
                      id="status-select"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
                      className="mt-1 flex h-9 w-full rounded border bg-background px-3 py-1 text-xs font-semibold"
                    >
                      {ORDER_STEPS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="courier-name" className="text-xs font-semibold">Courier Partner</Label>
                    <Input
                      id="courier-name"
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      placeholder="e.g. Blue Dart / Delhivery"
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="courier-tracking" className="text-xs font-semibold">Tracking Number / AWB</Label>
                    <Input
                      id="courier-tracking"
                      value={trackingId}
                      onChange={(e) => setTrackingId(e.target.value)}
                      placeholder="e.g. BD872193450IN"
                      className="mt-1 h-9 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <Label htmlFor="status-note" className="text-xs font-semibold">Milestone Note (Optional)</Label>
                    <Input
                      id="status-note"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="e.g. Dispatched from Thalassery hub"
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button type="submit" size="sm" className="text-xs font-bold uppercase tracking-wider">
                    Save Status Update
                  </Button>
                </div>
              </form>

              {/* Customer & Shipping Info */}
              <div className="grid gap-3 sm:grid-cols-2 text-xs border rounded p-3 bg-card">
                <div>
                  <p className="eyebrow text-muted-foreground text-[10px]">Customer Details</p>
                  <p className="font-bold text-foreground mt-0.5">{selectedOrder.customerName}</p>
                  <p className="text-muted-foreground">{selectedOrder.email}</p>
                  <p className="text-muted-foreground">{selectedOrder.customerPhone}</p>
                </div>

                <div>
                  <p className="eyebrow text-muted-foreground text-[10px]">Shipping Address</p>
                  <p className="font-medium text-foreground mt-0.5 leading-relaxed">
                    {selectedOrder.address.address}
                    {selectedOrder.address.landmark && <span className="block text-muted-foreground">Near {selectedOrder.address.landmark}</span>}
                    <span className="block">{selectedOrder.address.city}, {selectedOrder.address.state} – {selectedOrder.address.pincode}</span>
                  </p>
                </div>
              </div>

              {/* Order Items */}
              <div className="border rounded p-3 bg-card space-y-2">
                <p className="eyebrow text-muted-foreground text-[10px]">Purchased Accessories</p>
                <div className="divide-y">
                  {selectedOrder.items.map((it, i) => (
                    <div key={i} className="flex justify-between items-center py-2 text-xs">
                      <div>
                        <span className="font-bold text-secondary mr-2">{it.qty}×</span>
                        <span className="font-medium">{it.name}</span>
                        <span className="text-muted-foreground ml-1">
                          ({it.color}{it.size ? ` / ${it.size}` : ""})
                        </span>
                      </div>
                      <span className="font-bold tabular-nums">
                        {formatINR(it.price * it.qty)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-2 space-y-1 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatINR(selectedOrder.subtotal)}</span>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Discount ({selectedOrder.couponCode})</span>
                      <span>−{formatINR(selectedOrder.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span>{selectedOrder.shipping === 0 ? "Free" : formatINR(selectedOrder.shipping)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-foreground pt-1 border-t">
                    <span>Total ({selectedOrder.payment.toUpperCase()})</span>
                    <span className="text-primary">{formatINR(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>

              <OrderReturnsRefunds orderId={selectedOrder.id} />

              {/* Status History Timeline */}
              <div className="border rounded p-3 bg-card space-y-2">
                <p className="eyebrow text-muted-foreground text-[10px]">History & Milestones</p>
                <div className="space-y-1.5 text-xs">
                  {selectedOrder.history.map((h, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="size-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold uppercase text-[11px] text-foreground">{h.status}:</span>{" "}
                        <span className="text-muted-foreground">{h.note || "Updated"}</span>
                        <span className="text-[10px] text-muted-foreground block font-mono">{formatDate(h.date)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
