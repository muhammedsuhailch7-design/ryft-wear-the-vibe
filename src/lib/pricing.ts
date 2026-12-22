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

export type ShippingRules = {
  freeShippingThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
};

/** What the store charges until an admin saves different rules. The database uses the same defaults. */
export const DEFAULT_SHIPPING_RULES: ShippingRules = {
  freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  standardShippingFee: DELIVERY_OPTIONS.standard.fee,
  expressShippingFee: DELIVERY_OPTIONS.express.fee,
};

/** Standard courier is free once the subtotal goes above the free-shipping threshold. */
export function shippingFee(subtotal: number, method: DeliveryMethod, rules: ShippingRules = DEFAULT_SHIPPING_RULES): number {
  if (subtotal <= 0) return 0;
  if (method === "standard") return subtotal > rules.freeShippingThreshold ? 0 : rules.standardShippingFee;
  return rules.expressShippingFee;
}

/** Whole rupees only, as the database stores them. Returns an error message, or null when valid. */
export function validateShippingRules(rules: ShippingRules): string | null {
  const fields: [keyof ShippingRules, string, number][] = [
    ["freeShippingThreshold", "Free shipping threshold", 9_999_999],
    ["standardShippingFee", "Standard shipping fee", 99_999],
    ["expressShippingFee", "Express shipping fee", 99_999],
  ];
  for (const [key, label, max] of fields) {
    const v = rules[key];
    if (!Number.isInteger(v) || v < 0 || v > max) return `${label} must be a whole number from 0 to ${max.toLocaleString("en-IN")}.`;
  }
  return null;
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
