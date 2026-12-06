import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Lock,
  Package,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LogoImage } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  cartLines,
  cartSubtotal,
  useShop,
  type DeliveryMethod,
  type PaymentMethod,
} from "@/store/shop";
import { formatINR, couponDiscount, estimatedDelivery, formatDate } from "@/lib/pricing";
import { safeImageUrl } from "@/lib/placeholder";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — RYFT" },
      { name: "description", content: "Complete your order with Ryft." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

const STATES_IN = [
  "Kerala",
  "Tamil Nadu",
  "Karnataka",
  "Maharashtra",
  "Delhi",
  "Telangana",
  "Andhra Pradesh",
  "Gujarat",
  "Goa",
  "West Bengal",
  "Uttar Pradesh",
  "Rajasthan",
  "Punjab",
  "Madhya Pradesh",
  "Other",
];

function CheckoutPage() {
  const navigate = useNavigate();
  const cart = useShop((s) => s.cart);
  const products = useShop((s) => s.products);
  const coupons = useShop((s) => s.coupons);
  const storeSettings = useShop((s) => s.storeSettings);
  const user = useShop((s) => s.user);
  const logout = useShop((s) => s.logout);
  const savedAddresses = useShop((s) => s.addresses);
  const placeOrder = useShop((s) => s.placeOrder);

  const defaultAddr = savedAddresses[0];

  // Form State
  const [email, setEmail] = useState(user?.email || "suhail@example.com");
  const [phone, setPhone] = useState(user?.phone || defaultAddr?.phone || "9876543210");
  const [name, setName] = useState(user?.name || defaultAddr?.name || "Muhammed Suhail");
  const [address, setAddress] = useState(defaultAddr?.address || "12/340, Logan's Road");
  const [city, setCity] = useState(defaultAddr?.city || "Thalassery");
  const [state, setState] = useState(defaultAddr?.state || "Kerala");
  const [pincode, setPincode] = useState(defaultAddr?.pincode || "670101");
  const [landmark, setLandmark] = useState(defaultAddr?.landmark || "Near Old Bus Stand");

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [upiId, setUpiId] = useState("suhail@okaxis");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>("VIBE10");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lines = cartLines(cart, products);
  const subtotal = cartSubtotal(cart, products);

  const activeCoupon = coupons.find((c) => c.code === appliedCoupon && c.active);
  const discount = activeCoupon ? couponDiscount(activeCoupon as any, subtotal) : 0;
  const isFreeShipping = subtotal >= storeSettings.freeShippingThreshold && deliveryMethod === "standard";
  const shipping =
    deliveryMethod === "standard"
      ? (isFreeShipping ? 0 : storeSettings.standardShippingFee)
      : storeSettings.expressShippingFee;

  const total = Math.max(0, subtotal - discount + shipping);
  const eta = estimatedDelivery(new Date(), deliveryMethod);

  // If cart is empty, allow browsing
  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-surface flex flex-col justify-center items-center p-6 text-center">
        <Package className="size-16 text-muted-foreground mb-4" />
        <h1 className="font-display-italic text-3xl text-secondary">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground mb-6">
          Add items to your bag before checking out.
        </p>
        <Button asChild>
          <Link to="/shop">Shop Accessories</Link>
        </Button>
      </div>
    );
  }

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = couponCode.trim().toUpperCase();
    if (!clean) return;
    const match = coupons.find((c) => c.code === clean && c.active);
    if (!match) {
      toast.error("Invalid coupon code");
      return;
    }
    if (subtotal < match.minOrder) {
      toast.error(`Order min ${formatINR(match.minOrder)} required`);
      return;
    }
    setAppliedCoupon(match.code);
    setCouponCode("");
    toast.success(`Coupon ${match.code} applied!`);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();

    if (user?.role === "admin") {
      toast.error("Store Admins Cannot Place Orders", {
        description: "Admins cannot buy products to prevent dirtying revenue and stock logs. Please sign out or switch to a customer account.",
      });
      return;
    }

    if (!name.trim() || !phone.trim() || !address.trim() || !city.trim() || !pincode.trim()) {
      toast.error("Please fill in all required shipping address fields.");
      return;
    }

    setIsSubmitting(true);

    try {
      const orderItems = lines.map((l) => ({
        productId: l.productId,
        name: l.product.name,
        color: l.color,
        size: l.size,
        qty: l.qty,
        price: l.product.price,
        image: l.product.images[0],
      }));

      const newOrder = placeOrder({
        customerName: name,
        customerPhone: phone,
        email,
        address: {
          name,
          phone,
          address,
          city,
          state,
          pincode,
          landmark,
        },
        items: orderItems,
        subtotal,
        shipping,
        discount,
        couponCode: appliedCoupon || undefined,
        total,
        deliveryMethod,
        payment: paymentMethod,
        courierName: "Blue Dart Express",
        trackingId: `RYFT${Date.now().toString().slice(-8)}`,
        etaFrom: eta.from.toISOString(),
        etaTo: eta.to.toISOString(),
      });

      toast.success("Order Placed Successfully!", {
        description: `Order ID: ${newOrder.id}`,
      });

      navigate({ to: "/order-confirmation/$orderId", params: { orderId: newOrder.id } });
    } catch (err) {
      toast.error("Failed to place order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Clean Distraction-Free Header */}
      <header className="border-b bg-card sticky top-0 z-30">
        <div className="container-page flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <LogoImage className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Lock className="size-4 text-emerald-600" />
            <span className="hidden sm:inline">256-Bit SSL</span> Secure Checkout
          </div>
          <Link
            to="/cart"
            className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Return to cart
          </Link>
        </div>
      </header>

      <main className="container-page py-8 md:py-12">
        {user?.role === "admin" && (
          <div className="mb-6 rounded border-2 border-primary/20 bg-primary/5 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ShieldAlert className="size-5 text-primary shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-foreground">Signed in as Store Owner ({user.email})</p>
                <p className="text-muted-foreground">Admin accounts cannot place live orders. Order creation is disabled on this account.</p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline" className="text-xs shrink-0">
              <Link to="/admin">Go to Admin</Link>
            </Button>
          </div>
        )}
        <form onSubmit={handlePlaceOrder} className="grid gap-10 lg:grid-cols-[1fr_420px]">
          {/* Left Step Flow */}
          <div className="space-y-8">
            {/* Step 1: Contact Info */}
            <section className="rounded-sm border bg-card p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between border-b pb-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-6 place-items-center rounded-full bg-secondary text-[11px] font-bold text-highlight">
                    1
                  </span>
                  <h2 className="font-display-italic text-2xl text-secondary">
                    Contact Information
                  </h2>
                </div>
                {!user && (
                  <Link to="/login" className="text-xs text-primary underline underline-offset-2">
                    Already have an account? Log in
                  </Link>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="email" className="text-xs font-semibold">
                    Email address <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Order confirmation & courier updates will be sent here.
                  </p>
                </div>
                <div>
                  <Label htmlFor="phone" className="text-xs font-semibold">
                    Phone number <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="mt-1"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    For courier delivery OTP and tracking notifications.
                  </p>
                </div>
              </div>
            </section>

            {/* Step 2: Shipping Address */}
            <section className="rounded-sm border bg-card p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2.5 border-b pb-3 mb-4">
                <span className="grid size-6 place-items-center rounded-full bg-secondary text-[11px] font-bold text-highlight">
                  2
                </span>
                <h2 className="font-display-italic text-2xl text-secondary">
                  Delivery Address (India)
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="name" className="text-xs font-semibold">
                    Full name <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="First and last name"
                    className="mt-1"
                  />
                </div>

                <div className="sm:col-span-2">
                  <Label htmlFor="address" className="text-xs font-semibold">
                    Address / Flat / Building / Street <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="address"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Door no., building, street name"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="landmark" className="text-xs font-semibold">
                    Landmark (Optional)
                  </Label>
                  <Input
                    id="landmark"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Near Thalassery Bus Stand"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="pincode" className="text-xs font-semibold">
                    Pincode <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="pincode"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="6-digit PIN code"
                    maxLength={6}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="city" className="text-xs font-semibold">
                    City / Town <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City / Town"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="state" className="text-xs font-semibold">
                    State <span className="text-primary">*</span>
                  </Label>
                  <select
                    id="state"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {STATES_IN.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Step 3: Delivery Method */}
            <section className="rounded-sm border bg-card p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2.5 border-b pb-3 mb-4">
                <span className="grid size-6 place-items-center rounded-full bg-secondary text-[11px] font-bold text-highlight">
                  3
                </span>
                <h2 className="font-display-italic text-2xl text-secondary">
                  Delivery Method
                </h2>
              </div>

              <RadioGroup
                value={deliveryMethod}
                onValueChange={(val) => setDeliveryMethod(val as DeliveryMethod)}
                className="gap-3"
              >
                <div
                  className={`flex cursor-pointer items-center justify-between rounded-sm border p-4 transition-colors ${
                    deliveryMethod === "standard" ? "border-primary bg-primary/5" : "hover:bg-accent"
                  }`}
                  onClick={() => setDeliveryMethod("standard")}
                >
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="standard" id="del-standard" />
                    <div>
                      <Label htmlFor="del-standard" className="font-semibold text-sm cursor-pointer">
                        Standard Courier (Blue Dart / Delhivery)
                      </Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Estimated arrival: {formatDate(eta.from)} – {formatDate(eta.to)}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-sm">
                    {subtotal >= storeSettings.freeShippingThreshold ? (
                      <span className="text-emerald-600 font-semibold uppercase text-xs">Free</span>
                    ) : (
                      formatINR(storeSettings.standardShippingFee)
                    )}
                  </span>
                </div>

                <div
                  className={`flex cursor-pointer items-center justify-between rounded-sm border p-4 transition-colors ${
                    deliveryMethod === "express" ? "border-primary bg-primary/5" : "hover:bg-accent"
                  }`}
                  onClick={() => setDeliveryMethod("express")}
                >
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="express" id="del-express" />
                    <div>
                      <Label htmlFor="del-express" className="font-semibold text-sm cursor-pointer">
                        Express Priority Courier (Air Shipping)
                      </Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Priority dispatch within 24 hours · 1–3 business days
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-sm">
                    {formatINR(storeSettings.expressShippingFee)}
                  </span>
                </div>
              </RadioGroup>
            </section>

            {/* Step 4: Payment */}
            <section className="rounded-sm border bg-card p-5 sm:p-6 shadow-sm">
              <div className="flex items-center gap-2.5 border-b pb-3 mb-4">
                <span className="grid size-6 place-items-center rounded-full bg-secondary text-[11px] font-bold text-highlight">
                  4
                </span>
                <h2 className="font-display-italic text-2xl text-secondary">
                  Payment Method
                </h2>
              </div>

              <RadioGroup
                value={paymentMethod}
                onValueChange={(val) => setPaymentMethod(val as PaymentMethod)}
                className="gap-3"
              >
                {/* Cash on Delivery */}
                <div
                  className={`flex cursor-pointer flex-col rounded-sm border p-4 transition-colors ${
                    paymentMethod === "cod" ? "border-primary bg-primary/5" : "hover:bg-accent"
                  }`}
                  onClick={() => setPaymentMethod("cod")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="cod" id="pay-cod" />
                      <div>
                        <Label htmlFor="pay-cod" className="font-semibold text-sm cursor-pointer">
                          Cash on Delivery (COD)
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Pay cash or UPI upon delivery at your doorstep in Thalassery / India.
                        </p>
                      </div>
                    </div>
                    <Truck className="size-5 text-secondary" />
                  </div>
                </div>

                {/* UPI */}
                <div
                  className={`flex cursor-pointer flex-col rounded-sm border p-4 transition-colors ${
                    paymentMethod === "upi" ? "border-primary bg-primary/5" : "hover:bg-accent"
                  }`}
                  onClick={() => setPaymentMethod("upi")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="upi" id="pay-upi" />
                      <div>
                        <Label htmlFor="pay-upi" className="font-semibold text-sm cursor-pointer">
                          UPI (GPay / PhonePe / Paytm / BHIM)
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Instant payment via any UPI app or UPI ID.
                        </p>
                      </div>
                    </div>
                    <Wallet className="size-5 text-secondary" />
                  </div>
                  {paymentMethod === "upi" && (
                    <div className="mt-4 pt-3 border-t">
                      <Label htmlFor="upi-id" className="text-xs font-semibold">
                        Enter UPI ID
                      </Label>
                      <Input
                        id="upi-id"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="username@okaxis or 9876543210@paytm"
                        className="mt-1 h-9 text-xs"
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Simulated live gateway (Razorpay integration ready).
                      </p>
                    </div>
                  )}
                </div>

                {/* Credit / Debit Card */}
                <div
                  className={`flex cursor-pointer flex-col rounded-sm border p-4 transition-colors ${
                    paymentMethod === "card" ? "border-primary bg-primary/5" : "hover:bg-accent"
                  }`}
                  onClick={() => setPaymentMethod("card")}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="card" id="pay-card" />
                      <div>
                        <Label htmlFor="pay-card" className="font-semibold text-sm cursor-pointer">
                          Credit / Debit Card
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Visa, MasterCard, RuPay, Maestro.
                        </p>
                      </div>
                    </div>
                    <CreditCard className="size-5 text-secondary" />
                  </div>
                  {paymentMethod === "card" && (
                    <div className="mt-4 pt-3 border-t space-y-3">
                      <Input placeholder="Card number (XXXX XXXX XXXX XXXX)" className="h-9 text-xs" defaultValue="4111 2222 3333 4444" />
                      <div className="grid grid-cols-2 gap-2">
                        <Input placeholder="MM / YY" className="h-9 text-xs" defaultValue="12/28" />
                        <Input placeholder="CVV" className="h-9 text-xs" defaultValue="123" maxLength={4} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Net Banking */}
                <div
                  className={`flex cursor-pointer items-center justify-between rounded-sm border p-4 transition-colors ${
                    paymentMethod === "netbanking" ? "border-primary bg-primary/5" : "hover:bg-accent"
                  }`}
                  onClick={() => setPaymentMethod("netbanking")}
                >
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="netbanking" id="pay-nb" />
                    <div>
                      <Label htmlFor="pay-nb" className="font-semibold text-sm cursor-pointer">
                        Net Banking
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        All major Indian banks supported.
                      </p>
                    </div>
                  </div>
                </div>
              </RadioGroup>
            </section>
          </div>

          {/* Right Sticky Order Summary */}
          <div>
            <div className="sticky top-20 rounded-sm border bg-surface p-5 sm:p-6 shadow-sm space-y-5">
              <h3 className="font-display-italic text-2xl text-secondary border-b pb-3">
                Order Summary ({lines.length})
              </h3>

              {/* Items List */}
              <div className="max-h-60 overflow-y-auto divide-y pr-1">
                {lines.map((l) => (
                  <div key={l.key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="relative shrink-0">
                      <img
                        src={safeImageUrl(l.product.images[0], l.product.name, 100, 120)}
                        alt={l.product.name}
                        className="size-14 rounded-sm object-cover bg-card border"
                      />
                      <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-secondary text-[10px] font-bold text-highlight">
                        {l.qty}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{l.product.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {l.color} {l.size ? `· ${l.size}` : ""}
                      </p>
                    </div>
                    <span className="text-xs font-bold tabular-nums">
                      {formatINR(l.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Coupon Field */}
              <div className="border-t pt-4">
                {activeCoupon ? (
                  <div className="flex items-center justify-between rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <span>Coupon: <strong>{activeCoupon.code}</strong> (−{activeCoupon.type === "percent" ? `${activeCoupon.value}%` : formatINR(activeCoupon.value)})</span>
                    <button type="button" onClick={() => setAppliedCoupon(null)} className="text-xs font-bold text-emerald-700">✕</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Coupon code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="uppercase h-9 text-xs"
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={handleApplyCoupon} className="h-9">
                      Apply
                    </Button>
                  </div>
                )}
              </div>

              {/* Price Calculation */}
              <div className="space-y-2 border-t pt-4 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-foreground">{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount</span>
                    <span className="tabular-nums">−{formatINR(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping</span>
                  <span className="tabular-nums text-foreground">
                    {shipping === 0 ? <span className="text-emerald-600 font-semibold uppercase">Free</span> : formatINR(shipping)}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-3 text-base font-bold text-foreground">
                  <span>Total Amount</span>
                  <span className="tabular-nums text-primary text-xl">{formatINR(total)}</span>
                </div>
              </div>

              {/* Big Red Place Order Button OR Admin Checkout Guard */}
              {user?.role === "admin" ? (
                <div className="rounded-sm border-2 border-primary/20 bg-primary/5 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
                    <ShieldAlert className="size-4 shrink-0" />
                    <span>Admin Checkout Restricted</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    You are signed in as Store Owner (<strong>{user.email}</strong>). Store administrators cannot place live orders to avoid polluting revenue reports and inventory counts.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button asChild variant="outline" size="sm" className="text-xs">
                      <Link to="/admin">Go to Admin</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() => {
                        logout();
                        navigate({ to: "/login" });
                      }}
                      className="text-xs bg-primary hover:bg-primary-hover"
                    >
                      Sign Out to Buy
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full bg-primary hover:bg-primary-hover text-primary-foreground font-display-italic text-2xl tracking-wider uppercase py-6 shadow-md transition-all active:scale-[0.99]"
                >
                  {isSubmitting ? "Placing Order..." : `Place Order · ${formatINR(total)}`}
                </Button>
              )}

              <div className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
                <ShieldCheck className="size-4 text-emerald-600" />
                <span>100% Safe & Encrypted · Dispatched from Thalassery</span>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
