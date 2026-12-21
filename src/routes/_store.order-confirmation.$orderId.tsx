import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { CheckCircle2, ChevronRight, Package, Truck, Calendar, MapPin, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useShop } from "@/store/shop";
import { formatINR, formatDate } from "@/lib/pricing";
import { safeImageUrl } from "@/lib/placeholder";
import { PendingPayment } from '@/components/PendingPayment';

export const Route = createFileRoute("/_store/order-confirmation/$orderId")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { name: "robots", content: "noindex" },
      { title: "Order Confirmed — RYFT" },
      { name: "description", content: "Thank you for shopping with Ryft." },
      { property: "og:title", content: "Order Confirmed \u2014 RYFT" },
      { property: "og:description", content: "Thank you for shopping with Ryft." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrderConfirmationPage,
});

function OrderConfirmationPage() {
  const { orderId } = useParams({ from: "/_store/order-confirmation/$orderId" });
  const orders = useShop((s) => s.orders);

  const ready = useShop(s => s.accountReady);
  if (!ready) return <div className="container-page py-16" role="status">Loading order…</div>;
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <div className="container-page py-16 text-center">
        <h1 className="font-display-italic text-3xl text-secondary">Order not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">We could not find the requested order.</p>
        <Button asChild className="mt-6">
          <Link to="/">Back to Home</Link>
        </Button>
      </div>
    );
  }
  const pending = order.payment === 'razorpay' && order.paymentStatus !== 'paid';

  return (
    <div className="container-page max-w-3xl py-8 md:py-16">
      {/* Success banner */}
      <div className="text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-success/10 text-success">
          {pending ? <Package className="size-12" /> : <CheckCircle2 className="size-12" />}
        </div>
        <p className="mt-4 font-semibold uppercase tracking-widest text-xs text-primary">
          {pending ? 'Payment pending' : order.paymentTestMode ? 'Test payment verified — no real money collected' : 'Thank you for your order!'}
        </p>
        <h1 className="mt-2 break-words font-display-italic text-3xl text-secondary md:text-5xl">
          Order #{order.id}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {pending ? 'Your order is saved, but payment has not been confirmed.' : 'Your order is saved in your account. Courier details will appear after dispatch.'}
        </p>
      </div>
      {pending && <PendingPayment order={order} />}

      {/* Delivery details card */}
      <div className="mt-8 rounded-sm border bg-card p-6 shadow-sm">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary/10 text-secondary">
              <Calendar className="size-5" />
            </span>
            <div>
              <p className="eyebrow text-xs text-muted-foreground">Estimated Delivery</p>
              <p className="font-bold text-sm text-foreground mt-0.5">
                {formatDate(order.etaFrom)} – {formatDate(order.etaTo)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Via {order.courierName || "Standard Courier"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary/10 text-secondary">
              <MapPin className="size-5" />
            </span>
            <div>
              <p className="eyebrow text-xs text-muted-foreground">Shipping To</p>
              <p className="font-bold text-sm text-foreground mt-0.5">{order.address.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {order.address.address}, {order.address.city}, {order.address.state} – {order.address.pincode}
              </p>
            </div>
          </div>
        </div>

        {order.trackingId && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded bg-surface p-3 text-xs">
            <div>
              <span className="text-muted-foreground">Courier Tracking Number:</span>{" "}
              <strong className="font-mono text-foreground">{order.trackingId}</strong>
            </div>
            <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold uppercase text-emerald-800 text-[10px]">
              Ready for dispatch
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3 border-t pt-5">
          <Button asChild size="lg" className="flex-1">
            <Link to="/profile">
              <Truck className="size-4" /> Track Order in Profile
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </div>

      {/* Order Items Summary */}
      <div className="mt-8 rounded-sm border bg-surface p-6 shadow-sm">
        <h2 className="font-display-italic text-2xl text-secondary border-b pb-3 mb-4">
          Order Summary ({order.items.length} {order.items.length === 1 ? "item" : "items"})
        </h2>

        <div className="divide-y">
          {order.items.map((it, idx) => (
            <div key={idx} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded bg-card border font-bold text-xs text-secondary">
                  {it.qty}×
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">{it.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {it.color} {it.size ? `· ${it.size}` : ""}
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold tabular-nums">
                {formatINR(it.price * it.qty)}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 border-t pt-4 space-y-2 text-xs">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums text-foreground">{formatINR(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Discount</span>
              <span className="tabular-nums">−{formatINR(order.discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-muted-foreground">
            <span>Shipping</span>
            <span className="tabular-nums text-foreground">
              {order.shipping === 0 ? "Free" : formatINR(order.shipping)}
            </span>
          </div>
          <div className="flex justify-between border-t pt-3 text-base font-bold text-foreground">
            <span>{order.payment === "cod" ? "Amount due on delivery" : "Order total"}</span>
            <span className="tabular-nums text-primary text-xl">{formatINR(order.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
