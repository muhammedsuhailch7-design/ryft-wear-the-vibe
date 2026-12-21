import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight, ShieldAlert, ShieldCheck, ShoppingBag, Trash2, Tag, Truck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QtyStepper } from "@/components/product/QtyStepper";
import { FreeShippingMeter } from "@/components/layout/FreeShippingMeter";
import { cartCount, cartLines, cartSubtotal, useShop } from "@/store/shop";
import { formatINR, couponDiscount } from "@/lib/pricing";
import { safeImageUrl } from "@/lib/placeholder";

export const Route = createFileRoute("/_store/cart")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Shopping Cart — RYFT" },
      { name: "description", content: "Review your cart and proceed to checkout at Ryft." },
      { property: "og:title", content: "Shopping Cart \u2014 RYFT" },
      { property: "og:description", content: "Review your cart and proceed to checkout at Ryft." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const cart = useShop((s) => s.cart);
  const user = useShop((s) => s.user);
  const products = useShop((s) => s.products);
  const coupons = useShop((s) => s.coupons);
  const storeSettings = useShop((s) => s.storeSettings);
  const updateQty = useShop((s) => s.updateQty);
  const removeFromCart = useShop((s) => s.removeFromCart);
  const clearCart = useShop((s) => s.clearCart);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);

  const lines = cartLines(cart, products);
  const subtotal = cartSubtotal(cart, products);
  const totalCount = cartCount(cart);

  const activeCoupon = coupons.find((c) => c.code === appliedCouponCode && c.active);
  const discount = activeCoupon ? couponDiscount(activeCoupon, subtotal) : 0;
  const isFreeShipping = subtotal > storeSettings.freeShippingThreshold;
  const shipping = subtotal > 0 ? (isFreeShipping ? 0 : storeSettings.standardShippingFee) : 0;
  const grandTotal = Math.max(0, subtotal - discount + shipping);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;

    const found = coupons.find((c) => c.code === clean && c.active);
    if (!found) {
      toast.error("Invalid coupon code", { description: "Please check the code and try again." });
      return;
    }

    if (subtotal < found.minOrder) {
      toast.error(`Minimum order of ${formatINR(found.minOrder)} required for ${clean}`);
      return;
    }

    setAppliedCouponCode(found.code);
    setCouponInput("");
    toast.success(`Coupon ${found.code} applied!`, { description: found.label });
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    toast("Coupon removed");
  };

  if (lines.length === 0) {
    return (
      <div className="container-page py-16 md:py-24 text-center">
        <div className="mx-auto grid size-24 place-items-center rounded-full bg-surface">
          <ShoppingBag className="size-10 text-secondary" />
        </div>
        <h1 className="mt-6 font-display-italic text-4xl md:text-5xl text-secondary">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm mx-auto">
          You haven't added any accessories yet. Discover our fresh drops of belts, caps, wallets, and chains.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/shop">Explore Shop</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/shop/$category" params={{ category: "new-arrivals" }}>
              New Arrivals
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-6 md:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">Cart</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b pb-4">
        <div>
          <h1 className="font-display-italic text-4xl text-secondary md:text-6xl">
            Shopping Cart
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            {totalCount} {totalCount === 1 ? "item" : "items"} in your bag
          </p>
        </div>
        <button
          type="button"
          onClick={() => clearCart()}
          className="text-xs text-muted-foreground hover:text-primary underline underline-offset-4"
        >
          Clear cart
        </button>
      </div>

      <div className="mb-6">
        <FreeShippingMeter subtotal={subtotal} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        {/* Cart Item List */}
        <div className="space-y-4">
          <div className="divide-y rounded-sm border bg-card">
            {lines.map((l) => (
              <div key={l.key} className="flex gap-4 p-4 sm:p-5">
                <Link to="/product/$slug" params={{ slug: l.product.slug }} className="shrink-0">
                  <img
                    src={safeImageUrl(l.product.images[0], l.product.name, 200, 260)}
                    alt={l.product.name}
                    className="h-28 w-24 rounded-sm bg-surface object-cover sm:h-32 sm:w-28"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to="/product/$slug"
                        params={{ slug: l.product.slug }}
                        className="font-medium text-sm sm:text-base hover:text-primary transition-colors"
                      >
                        {l.product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(l.key)}
                        aria-label={`Remove ${l.product.name}`}
                        className="text-muted-foreground hover:text-primary p-1"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Colour: <strong className="text-foreground">{l.color}</strong>
                      {l.size && (
                        <> · Size: <strong className="text-foreground">{l.size}</strong></>
                      )}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Unit price: {formatINR(l.product.price)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t pt-3">
                    <QtyStepper
                      value={l.qty}
                      onChange={(qty) => updateQty(l.key, qty)}
                      size="sm"
                    />
                    <span className="font-bold text-base tabular-nums">
                      {formatINR(l.lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/shop">← Continue Shopping</Link>
            </Button>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="h-fit space-y-5 rounded-sm border bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 className="font-display-italic text-2xl text-secondary">
            Order Summary
          </h2>

          {/* Coupon input */}
          <div>
            <label htmlFor="coupon" className="eyebrow block mb-2 text-xs">
              Discount Code
            </label>
            {activeCoupon ? (
              <div className="flex items-center justify-between rounded-sm border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <div className="flex items-center gap-1.5 font-medium">
                  <Tag className="size-3.5" />
                  <span>{activeCoupon.code}</span>
                  <span className="text-emerald-600 font-normal">({activeCoupon.label})</span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-emerald-700 hover:text-destructive font-bold text-xs"
                >
                  ✕
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <Input
                  id="coupon"
                  placeholder="e.g. VIBE10"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="uppercase h-9 text-xs"
                />
                <Button type="submit" variant="secondary" size="sm" className="h-9">
                  Apply
                </Button>
              </form>
            )}
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Tip: Use <strong>VIBE10</strong> for 10% off or <strong>RYFT100</strong> for ₹100 off on ₹799+
            </p>
          </div>

          {/* Price Breakdown */}
          <div className="space-y-2.5 border-t pt-4 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums text-foreground">{formatINR(subtotal)}</span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Discount ({activeCoupon?.code})</span>
                <span className="tabular-nums">−{formatINR(discount)}</span>
              </div>
            )}

            <div className="flex justify-between text-muted-foreground">
              <span className="flex items-center gap-1">
                Estimated Shipping
              </span>
              <span className="tabular-nums text-foreground">
                {shipping === 0 ? (
                  <span className="text-emerald-600 font-semibold uppercase text-xs">Free</span>
                ) : (
                  formatINR(shipping)
                )}
              </span>
            </div>

            <div className="flex justify-between border-t pt-3 text-base font-bold text-foreground">
              <span>Estimated Total</span>
              <span className="tabular-nums text-lg text-primary">{formatINR(grandTotal)}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Tax included. Courier delivery across India.
            </p>
          </div>

          {user?.role === "admin" && (
            <div className="rounded border border-primary/20 bg-primary/5 p-2.5 text-[11px] text-muted-foreground flex items-center gap-2">
              <ShieldAlert className="size-4 text-primary shrink-0" />
              <span>Admin account detected. Checkout order creation is restricted for store owners.</span>
            </div>
          )}

          <Button asChild size="lg" className="w-full text-sm font-bold uppercase tracking-wider">
            <Link to="/checkout">
              Proceed to Checkout <ArrowRight className="size-4" />
            </Link>
          </Button>

          <div className="space-y-2 border-t pt-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Truck className="size-4 text-secondary" />
              <span>Courier dispatch from Thalassery across India</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-secondary" />
              <span>Secure UPI, Card, Net Banking & COD supported</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
