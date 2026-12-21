import { createFileRoute } from "@tanstack/react-router";
import {
  Eye,
  Mail,
  MapPin,
  Package,
  Phone,
  Search,
  ShoppingBag,
  Users,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useShop, type Order } from "@/store/shop";
import { formatINR, formatDate } from "@/lib/pricing";

export const Route = createFileRoute("/admin/customers")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Customer Management — RYFT Admin" },
      { name: "description", content: "Manage customer management for the RYFT fashion accessories store." },
      { property: "og:title", content: "Customer Management \u2014 RYFT Admin" },
      { property: "og:description", content: "Manage customer management for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminCustomersManager,
});

type CustomerRecord = {
  name: string;
  email: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
  orders: Order[];
};

function AdminCustomersManager() {
  const shop = useShop();
  const orders = shop.orders;
  const currentUser = shop.user;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  // Group orders by email to derive customer records
  const customerMap: Record<string, CustomerRecord> = {};

  // Include current logged-in user if exists
  if (currentUser) {
    customerMap[currentUser.email.toLowerCase()] = {
      name: currentUser.name,
      email: currentUser.email,
      phone: currentUser.phone,
      orderCount: 0,
      totalSpent: 0,
      lastOrderDate: currentUser.createdAt,
      orders: [],
    };
  }

  // Aggregate orders
  orders.forEach((o) => {
    const key = o.email.toLowerCase();
    if (!customerMap[key]) {
      customerMap[key] = {
        name: o.customerName || "Customer",
        email: o.email,
        phone: o.customerPhone || "N/A",
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: o.createdAt,
        orders: [],
      };
    }
    customerMap[key].orderCount += 1;
    customerMap[key].totalSpent += o.total;
    customerMap[key].orders.push(o);
    if (new Date(o.createdAt) > new Date(customerMap[key].lastOrderDate)) {
      customerMap[key].lastOrderDate = o.createdAt;
    }
  });

  const customersList = Object.values(customerMap);

  const filtered = customersList.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(q)
    );
  });

  return (
    <div className="p-5 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Customer Directory
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            View customer profiles, purchase volume, contact info, and lifetime order histories.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-card p-4 rounded border shadow-sm text-xs">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Search by customer name, email or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 text-xs"
          />
        </div>
        <span className="text-muted-foreground text-xs">
          Showing <strong>{filtered.length}</strong> customers
        </span>
      </div>

      {/* Customer Table */}
      <div className="rounded-sm border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted-foreground uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="p-3.5">Customer Name</th>
                <th className="p-3.5">Contact Details</th>
                <th className="p-3.5">Total Orders</th>
                <th className="p-3.5">Total Spent</th>
                <th className="p-3.5">Last Active</th>
                <th className="p-3.5 text-right">Order History</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    No customers found matching search.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.email} className="hover:bg-surface/50">
                    <td className="p-3.5 font-bold text-foreground">
                      {c.name}
                    </td>
                    <td className="p-3.5">
                      <p className="text-secondary font-medium">{c.email}</p>
                      <p className="text-[11px] text-muted-foreground">{c.phone}</p>
                    </td>
                    <td className="p-3.5 font-semibold text-secondary">
                      {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
                    </td>
                    <td className="p-3.5 font-bold text-foreground tabular-nums">
                      {formatINR(c.totalSpent)}
                    </td>
                    <td className="p-3.5 text-muted-foreground">
                      {formatDate(c.lastOrderDate)}
                    </td>
                    <td className="p-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedCustomer(c)}
                        className="text-xs h-7 gap-1"
                      >
                        <Eye className="size-3" /> View Orders
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Orders Modal */}
      {selectedCustomer && (
        <Dialog open={!!selectedCustomer} onOpenChange={(open) => !open && setSelectedCustomer(null)}>
          <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display-italic text-2xl text-secondary">
                Customer: {selectedCustomer.name}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              <div className="p-3 rounded bg-surface border text-xs grid grid-cols-2 gap-2">
                <div>
                  <span className="text-muted-foreground">Email:</span>
                  <p className="font-semibold text-foreground">{selectedCustomer.email}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Phone:</span>
                  <p className="font-semibold text-foreground">{selectedCustomer.phone}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Total Orders:</span>
                  <p className="font-semibold text-secondary">{selectedCustomer.orderCount}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Lifetime Value:</span>
                  <p className="font-bold text-primary">{formatINR(selectedCustomer.totalSpent)}</p>
                </div>
              </div>

              <div>
                <h3 className="eyebrow text-xs mb-2">Order History</h3>
                {selectedCustomer.orders.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No placed orders yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomer.orders.map((o) => (
                      <div key={o.id} className="p-3 rounded border bg-card text-xs space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="font-mono font-bold text-secondary">#{o.id}</span>
                          <span className="font-semibold uppercase text-[10px] text-primary">{o.status}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{formatDate(o.createdAt)} · {o.payment.toUpperCase()}</p>
                        <div className="text-[11px] text-foreground">
                          {o.items.map((it, i) => (
                            <span key={i} className="inline-block mr-2">
                              {it.qty}× {it.name}
                            </span>
                          ))}
                        </div>
                        <div className="flex justify-between items-center border-t pt-1 font-bold">
                          <span>Total</span>
                          <span className="tabular-nums text-primary">{formatINR(o.total)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
