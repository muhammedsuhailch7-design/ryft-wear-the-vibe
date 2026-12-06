import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { checkoutSchema, type CheckoutInput } from '@/lib/checkout-validation';
const orderInput = z.object({ orderId: z.string().regex(/^RYFT-[A-F0-9]{12}$/) });
export const getPaymentAvailability = createServerFn({ method: 'GET' }).handler(async () => {
  const { paymentConfig } = await import('@/lib/razorpay.server');
  try { return { available: true, testMode: paymentConfig().testMode }; } catch { return { available: false, testMode: false }; }
});
export const startOnlinePayment = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: CheckoutInput) => checkoutSchema.parse(input)).handler(async ({ data, context }) => {
    const { paymentConfig, checkoutSession } = await import('@/lib/razorpay.server');
    paymentConfig();
    const { data: prepared, error } = await context.supabase.rpc('prepare_razorpay_order', { request_id: data.requestId, lines: data.lines, shipping_address: data.address, delivery_method: data.deliveryMethod, ...(data.couponCode ? { coupon_code: data.couponCode } : {}) });
    if (error) throw new Error(error.message);
    const order = z.object({ id: z.string() }).parse(prepared);
    return checkoutSession(order.id);
  });
export const resumeOnlinePayment = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: { orderId: string }) => orderInput.parse(input)).handler(async ({ data, context }) => {
    const { data: owned, error } = await context.supabase.from('orders').select('id').eq('id', data.orderId).eq('user_id', context.userId).single();
    if (error || !owned) throw new Error('Order not found.');
    const { checkoutSession } = await import('@/lib/razorpay.server');
    return checkoutSession(owned.id);
  });
export const confirmOnlinePayment = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: { orderId: string }) => orderInput.parse(input)).handler(async ({ data, context }) => {
    const { data: owned, error } = await context.supabase.from('orders').select('id').eq('id', data.orderId).eq('user_id', context.userId).single();
    if (error || !owned) throw new Error('Order not found.');
    const { confirmPayment } = await import('@/lib/razorpay.server');
    return confirmPayment(owned.id);
  });
