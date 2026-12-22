import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { Order } from '@/store/shop';
import { estimatedDelivery } from '@/lib/pricing';

/** All orders, for store owners only. Row-level security returns nothing to other users. */
export async function loadAllOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('id,data,created_at')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const order = row.data as unknown as Order;
    const eta = estimatedDelivery(new Date(row.created_at), order.deliveryMethod);
    return { ...order, id: row.id, createdAt: row.created_at, etaFrom: eta.from.toISOString(), etaTo: eta.to.toISOString() };
  });
}

/** Save status, history, courier and tracking for one order without touching its other stored fields. */
export async function saveOrderProgress(order: Order): Promise<void> {
  const { data: row, error: readError } = await supabase.from('orders').select('data').eq('id', order.id).single();
  if (readError || !row) throw new Error(readError?.message || 'Order not found.');
  const next = {
    ...(row.data as Record<string, unknown>),
    status: order.status,
    history: order.history,
    courierName: order.courierName ?? null,
    trackingId: order.trackingId ?? null,
  };
  const { error } = await supabase.from('orders').update({ data: next as unknown as NonNullable<Json> }).eq('id', order.id);
  if (error) throw new Error(error.message);
}
