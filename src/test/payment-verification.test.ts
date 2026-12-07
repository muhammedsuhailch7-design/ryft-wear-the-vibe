import { describe, expect, it } from 'vitest';
import { isVerifiedPayment, webhookSchema } from '@/lib/payment-verification';
describe('Razorpay proof of payment', () => {
  const paid = { id: 'order_123', amount: 49900, amount_paid: 49900, currency: 'INR', status: 'paid' };
  it('accepts a provider-confirmed ₹499 payment as 49900 paise', () => expect(isVerifiedPayment(paid, 'order_123', 49900)).toBe(true));
  it('rejects an unpaid or merely authorized transaction', () => expect(isVerifiedPayment({ ...paid, status: 'attempted' }, 'order_123', 49900)).toBe(false));
  it('rejects a different order', () => expect(isVerifiedPayment(paid, 'order_other', 49900)).toBe(false));
  it('rejects a partial payment', () => expect(isVerifiedPayment({ ...paid, amount_paid: 10000 }, 'order_123', 49900)).toBe(false));
  it('rejects a different total', () => expect(isVerifiedPayment(paid, 'order_123', 59900)).toBe(false));
  it('rejects a different currency', () => expect(isVerifiedPayment({ ...paid, currency: 'USD' }, 'order_123', 49900)).toBe(false));
});
describe('Razorpay webhook order references', () => {
  it('accepts payment notifications containing the provider order id', () => {
    const event = webhookSchema.parse({ payload: { payment: { entity: { order_id: 'order_123ABC' } } } });
    expect(event.payload.payment?.entity.order_id).toBe('order_123ABC');
  });
  it('accepts order notifications containing the provider order id', () => {
    const event = webhookSchema.parse({ payload: { order: { entity: { id: 'order_123ABC' } } } });
    expect(event.payload.order?.entity.id).toBe('order_123ABC');
  });
  it('rejects invalid order ids rather than trusting the event', () => {
    expect(webhookSchema.safeParse({ payload: { payment: { entity: { order_id: '../payments' } } } }).success).toBe(false);
  });
});
