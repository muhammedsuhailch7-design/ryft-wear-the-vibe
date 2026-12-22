import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { loadCatalog } from '@/lib/catalog-sync';
import { estimatedDelivery } from '@/lib/pricing';
import { useShop, type Order, type RefundMethod } from '@/store/shop';

// Returns and refunds for one order. The database checks that the caller is an owner, that quantities
// and amounts are within what was ordered and paid, and applies each change in one step.
// Refunds are records of money already sent back; nothing here moves money.

function applyToStore(data: Json | null): Order {
  const row = data as unknown as Order & { createdAt: string };
  const eta = estimatedDelivery(new Date(row.createdAt), row.deliveryMethod);
  const order: Order = { ...row, etaFrom: eta.from.toISOString(), etaTo: eta.to.toISOString() };
  useShop.setState((s) => ({ orders: s.orders.map((o) => (o.id === order.id ? order : o)) }));
  return order;
}

export type ReturnItemInput = { productId: string; color: string; size?: string; qty: number };

export async function recordReturn(input: {
  orderId: string;
  items: ReturnItemInput[];
  reason: string;
  status: 'requested' | 'received';
  restock: boolean;
  note?: string;
}): Promise<Order> {
  const { data, error } = await supabase.rpc('admin_add_order_return', {
    p_order: input.orderId,
    p_items: input.items as unknown as Json,
    p_reason: input.reason,
    p_status: input.status,
    p_restock: input.restock,
    p_note: input.note || undefined,
  });
  if (error) throw new Error(error.message);
  void loadCatalog().catch(() => undefined); // a return can put items back in stock
  return applyToStore(data);
}

export async function resolveReturn(orderId: string, returnId: string, status: 'received' | 'rejected', restock: boolean): Promise<Order> {
  const { data, error } = await supabase.rpc('admin_set_return_status', {
    p_order: orderId,
    p_return_id: returnId,
    p_status: status,
    p_restock: restock,
  });
  if (error) throw new Error(error.message);
  void loadCatalog().catch(() => undefined);
  return applyToStore(data);
}

export async function recordRefund(input: {
  orderId: string;
  amount: number;
  method: RefundMethod;
  reference?: string;
  note?: string;
}): Promise<Order> {
  const { data, error } = await supabase.rpc('admin_add_order_refund', {
    p_order: input.orderId,
    p_amount: input.amount,
    p_method: input.method,
    p_reference: input.reference || undefined,
    p_note: input.note || undefined,
  });
  if (error) throw new Error(error.message);
  return applyToStore(data);
}

export const refundedTotal = (o: Pick<Order, 'refunds'>) => (o.refunds ?? []).reduce((sum, r) => sum + r.amount, 0);
