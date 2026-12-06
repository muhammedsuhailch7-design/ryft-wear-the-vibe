export const FREE_SHIPPING_THRESHOLD = 999;

export type DeliveryMethod = "standard" | "express";

export const DELIVERY_OPTIONS: Record<
  DeliveryMethod,
  { label: string; fee: number; minDays: number; maxDays: number; note: string }
> = {
  standard: {
    label: "Standard courier",
    fee: 79,
    minDays: 3,
    maxDays: 6,
    note: `Free on orders above ₹${FREE_SHIPPING_THRESHOLD}`,
  },
  express: { label: "Express", fee: 149, minDays: 1, maxDays: 3, note: "Priority dispatch" },
};

/** Standard courier is free once the subtotal reaches the free-shipping threshold. */
export function shippingFee(subtotal: number, method: DeliveryMethod): number {
  if (subtotal <= 0) return 0;
  if (method === "standard") return subtotal > FREE_SHIPPING_THRESHOLD ? 0 : DELIVERY_OPTIONS.standard.fee;
  return DELIVERY_OPTIONS.express.fee;
}

export type Coupon = { code: string; label: string; type: "percent" | "flat"; value: number; minSubtotal: number };

export const COUPONS: Coupon[] = [
  { code: "RYFT10", label: "10% off your order", type: "percent", value: 10, minSubtotal: 0 },
  { code: "VIBE100", label: "₹100 off orders of ₹799+", type: "flat", value: 100, minSubtotal: 799 },
];

export function findCoupon(code: string): Coupon | undefined {
  return COUPONS.find((c) => c.code === code.trim().toUpperCase());
}

export function couponDiscount(coupon: (Omit<Coupon, "minSubtotal"> & { minSubtotal?: number; minOrder?: number }) | undefined, subtotal: number): number {
  if (!coupon || subtotal < (coupon.minSubtotal ?? coupon.minOrder ?? 0)) return 0;
  const d = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  return Math.min(d, subtotal);
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatINR = (n: number) => inr.format(n);

export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0) added++; // couriers skip Sundays
  }
  return d;
}

export function estimatedDelivery(from: Date, method: DeliveryMethod): { from: Date; to: Date } {
  const o = DELIVERY_OPTIONS[method];
  return { from: addBusinessDays(from, o.minDays), to: addBusinessDays(from, o.maxDays) };
}

export const formatDate = (d: Date | string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(d).toLocaleDateString("en-IN", opts);
