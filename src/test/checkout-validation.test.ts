import { describe, expect, it } from 'vitest';
import { deliveryAddressSchema, checkoutSchema } from '@/lib/checkout-validation';
import { couponDiscount, shippingFee } from '@/lib/pricing';
const address = { name: 'Test Customer', phone: '9876543210', pincode: '670101', address: 'Test Street 12', city: 'Thalassery', state: 'Kerala' };
describe('India delivery checkout', () => {
  it('accepts a complete Indian delivery address', () => expect(deliveryAddressSchema.safeParse(address).success).toBe(true));
  it('rejects an incomplete PIN code', () => expect(deliveryAddressSchema.safeParse({ ...address, pincode: '67010' }).success).toBe(false));
  it('rejects an invalid Indian mobile number', () => expect(deliveryAddressSchema.safeParse({ ...address, phone: '123' }).success).toBe(false));
  it('requires a signed order request identifier and items', () => expect(checkoutSchema.safeParse({ address, lines: [], deliveryMethod: 'standard', requestId: 'bad' }).success).toBe(false));
  it('gives free standard shipping only above ₹999', () => { expect(shippingFee(999, 'standard')).toBe(79); expect(shippingFee(1000, 'standard')).toBe(0); });
  it('honors the store coupon minimum', () => { const coupon = { code: 'RYFT100', label: 'Discount', type: 'flat' as const, value: 100, minOrder: 799 }; expect(couponDiscount(coupon, 798)).toBe(0); expect(couponDiscount(coupon, 799)).toBe(100); });
});
