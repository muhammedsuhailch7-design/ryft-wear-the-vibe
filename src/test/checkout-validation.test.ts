import { describe, expect, it } from 'vitest';
import { deliveryAddressSchema, checkoutSchema } from '@/lib/checkout-validation';
import { couponDiscount, shippingFee, validateShippingRules } from '@/lib/pricing';
const address = { name: 'Test Customer', phone: '9876543210', pincode: '670101', address: 'Test Street 12', city: 'Thalassery', state: 'Kerala' };
describe('India delivery checkout', () => {
  it('accepts a complete Indian delivery address', () => expect(deliveryAddressSchema.safeParse(address).success).toBe(true));
  it('rejects an incomplete PIN code', () => expect(deliveryAddressSchema.safeParse({ ...address, pincode: '67010' }).success).toBe(false));
  it('rejects an invalid Indian mobile number', () => expect(deliveryAddressSchema.safeParse({ ...address, phone: '123' }).success).toBe(false));
  it('requires a signed order request identifier and items', () => expect(checkoutSchema.safeParse({ address, lines: [], deliveryMethod: 'standard', requestId: 'bad' }).success).toBe(false));
  it('gives free standard shipping only above ₹999', () => { expect(shippingFee(999, 'standard')).toBe(79); expect(shippingFee(1000, 'standard')).toBe(0); });
  it('honors the store coupon minimum', () => { const coupon = { code: 'RYFT100', label: 'Discount', type: 'flat' as const, value: 100, minOrder: 799 }; expect(couponDiscount(coupon, 798)).toBe(0); expect(couponDiscount(coupon, 799)).toBe(100); });
});

describe('configurable shipping rules', () => {
  const rules = { freeShippingThreshold: 1499, standardShippingFee: 49, expressShippingFee: 199 };
  it('prices with the saved rules and keeps the original defaults without them', () => {
    expect(shippingFee(1499, 'standard', rules)).toBe(49);
    expect(shippingFee(1500, 'standard', rules)).toBe(0);
    expect(shippingFee(100, 'express', rules)).toBe(199);
    expect(shippingFee(0, 'standard', rules)).toBe(0);
    expect(shippingFee(999, 'standard')).toBe(79);
  });
  it('accepts whole rupees and rejects anything else', () => {
    expect(validateShippingRules(rules)).toBeNull();
    expect(validateShippingRules({ ...rules, standardShippingFee: 0 })).toBeNull();
    expect(validateShippingRules({ ...rules, standardShippingFee: -1 })).toMatch(/Standard shipping fee/);
    expect(validateShippingRules({ ...rules, expressShippingFee: 49.5 })).toMatch(/Express shipping fee/);
    expect(validateShippingRules({ ...rules, freeShippingThreshold: Number.NaN })).toMatch(/Free shipping threshold/);
    expect(validateShippingRules({ ...rules, freeShippingThreshold: 10_000_000 })).toMatch(/Free shipping threshold/);
  });
});
