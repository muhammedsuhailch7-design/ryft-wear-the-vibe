import { z } from 'zod';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { estimatedDelivery } from '@/lib/pricing';
import { isVerifiedPayment, providerOrderSchema } from '@/lib/payment-verification';
import type { Order } from '@/store/shop';

export function paymentConfig() {
  const directKeyId = process.env['RAZORPAY_KEY_ID'];
  const directKeySecret = process.env['RAZORPAY_KEY_SECRET'];
  if (directKeyId && directKeySecret) {
    return {
      mode: 'direct' as const,
      keyId: directKeyId,
      keySecret: directKeySecret,
      testMode: directKeyId.startsWith('rzp_test_'),
    };
  }

  const lovableKey = process.env['LOVABLE_API_KEY'];
  const connectionKey = process.env['RAZORPAY_CONNECTION_KEY'];
  const keyId = process.env['RAZORPAY_CONNECTION_KEY_ID'];
  if (lovableKey && connectionKey && keyId) {
    return {
      mode: 'lovable' as const,
      lovableKey,
      connectionKey,
      keyId,
      testMode: keyId.startsWith('rzp_test_'),
    };
  }

  throw new Error('Online payments are not set up yet.');
}
export async function razorpay(path: string, body?: unknown) {
  const cfg = paymentConfig();
  const url =
    cfg.mode === 'direct'
      ? `https://api.razorpay.com/v1/${path}`
      : `https://connector-gateway.lovable.dev/razorpay/${path}`;
  const headers: Record<string, string> =
    cfg.mode === 'direct'
      ? {
          Authorization: `Basic ${btoa(`${cfg.keyId}:${cfg.keySecret}`)}`,
          'Content-Type': 'application/json',
        }
      : {
          Authorization: `Bearer ${cfg.lovableKey}`,
          'X-Connection-Api-Key': cfg.connectionKey,
          'Content-Type': 'application/json',
        };

  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) { const detail = await response.text(); console.error(`Razorpay failed [${response.status}]: ${detail}`); throw new Error(`Payment service error (${response.status}). Please retry or contact the store.`); }
  return response.json() as Promise<unknown>;
}
export function orderDto(row: { id: string; created_at: string; data: unknown }) {
  const order = row.data as Order;
  const eta = estimatedDelivery(new Date(row.created_at), order.deliveryMethod);
  return { ...order, id: row.id, createdAt: row.created_at, etaFrom: eta.from.toISOString(), etaTo: eta.to.toISOString() };
}
export async function readOrder(orderId: string) {
  const { data, error } = await supabaseAdmin.from('orders').select('id,data,created_at,razorpay_order_id').eq('id', orderId).single();
  if (error || !data) throw new Error('Order could not be loaded.');
  return data;
}
export async function checkoutSession(orderId: string) {
  const config = paymentConfig();
  let row = await readOrder(orderId);
  const order = orderDto(row);
  if (order.payment !== 'razorpay') throw new Error('This is a cash-on-delivery order.');
  if (order.paymentStatus === 'paid') return { order, session: null };
  if (!row.razorpay_order_id) {
    const token = crypto.randomUUID();
    const { data: claimed, error } = await supabaseAdmin.rpc('claim_razorpay_creation', { order_id: orderId, token });
    if (error) throw new Error(error.message);
    if (!claimed) throw new Error('Your payment is being prepared. Please retry in a minute.');
    try {
      const created = providerOrderSchema.parse(await razorpay('orders', { amount: order.total * 100, currency: 'INR', receipt: orderId, notes: { orderId } }));
      if (created.amount !== order.total * 100 || created.currency !== 'INR') throw new Error('Payment amount mismatch.');
      const { data: attached, error: saveError } = await supabaseAdmin.rpc('attach_razorpay_order', { order_id: orderId, token, provider_id: created.id });
      if (saveError || !attached) throw new Error('Payment could not be saved. Please retry.');
    } catch (error) {
      await supabaseAdmin.from('orders').update({ payment_creation_until: null, payment_creation_token: null }).eq('id', orderId).eq('payment_creation_token', token);
      throw error;
    }
    row = await readOrder(orderId);
  }
  if (!row.razorpay_order_id) throw new Error('Payment could not be prepared.');
  return { order, session: { orderId, providerOrderId: row.razorpay_order_id, keyId: config.keyId, amount: order.total * 100, currency: 'INR', testMode: config.testMode } };
}
export async function confirmPayment(orderId: string) {
  const row = await readOrder(orderId);
  const order = orderDto(row);
  if (order.payment !== 'razorpay' || order.paymentStatus === 'paid' || !row.razorpay_order_id) return order;
  const providerId = row.razorpay_order_id;
  let providerOrder = providerOrderSchema.parse(await razorpay(`orders/${providerId}`));
  if (providerOrder.id !== providerId || providerOrder.amount !== order.total * 100 || providerOrder.currency !== 'INR') throw new Error('Payment amount mismatch.');
  if (providerOrder.status === 'attempted') {
    const payments = z.object({ items: z.array(z.object({ id: z.string(), order_id: z.string(), status: z.string(), amount: z.number().int(), currency: z.string() })) }).parse(await razorpay(`orders/${providerId}/payments`));
    const authorized = payments.items.find(p => p.order_id === providerId && p.status === 'authorized' && p.currency === 'INR' && p.amount === order.total * 100);
    if (authorized) {
      await razorpay(`payments/${authorized.id}/capture`, { amount: order.total * 100, currency: 'INR' });
      providerOrder = providerOrderSchema.parse(await razorpay(`orders/${providerId}`));
    }
  }
  if (isVerifiedPayment(providerOrder, providerId, order.total * 100)) {
    const { error } = await supabaseAdmin.rpc('mark_razorpay_paid', { order_id: orderId, provider_id: providerId, paid_paise: providerOrder.amount_paid, is_test: paymentConfig().testMode });
    if (error) throw new Error('Payment verification could not be saved. Please retry.');
  }
  return orderDto(await readOrder(orderId));
}
