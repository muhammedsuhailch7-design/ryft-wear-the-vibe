import { describe, expect, it } from 'vitest';
import { isVerifiedPayment } from '@/lib/payment-verification';
describe('Razorpay proof of payment', () => {
  const paid = { id: 'order_123', amount: 49900, amount_paid: 49900, currency: 'INR', status: 'paid' };
  it('accepts a provider-confirmed ₹499 payment as 49900 paise', () => expect(isVerifiedPayment(paid, 'order_123', 49900)).toBe(true));
  it('rejects an unpaid or merely authorized transaction', () => expect(isVerifiedPayment({ ...paid, status: 'attempted' }, 'order_123', 49900)).toBe(false));
  it('rejects a different order', () => expect(isVerifiedPayment(paid, 'order_other', 49900)).toBe(false));
  it('rejects a partial payment', () => expect(isVerifiedPayment({ ...paid, amount_paid: 10000 }, 'order_123', 49900)).toBe(false));
  it('rejects a different total', () => expect(isVerifiedPayment(paid, 'order_123', 59900)).toBe(false));
  it('rejects a different currency', () => expect(isVerifiedPayment({ ...paid, currency: 'USD' }, 'order_123', 49900)).toBe(false));
});
