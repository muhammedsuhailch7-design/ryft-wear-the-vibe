import { z } from 'zod';
export const providerOrderSchema = z.object({ id: z.string(), amount: z.number().int(), amount_paid: z.number().int(), currency: z.string(), status: z.string() });
export function isVerifiedPayment(order: z.infer<typeof providerOrderSchema>, providerId: string, totalPaise: number) {
  return order.id === providerId && order.currency === 'INR' && order.amount === totalPaise && order.amount_paid === totalPaise && order.status === 'paid';
}
export const webhookSchema = z.object({ payload: z.object({ payment: z.object({ entity: z.object({ order_id: z.string().regex(/^order_[A-Za-z0-9]+$/) }) }).optional(), order: z.object({ entity: z.object({ id: z.string().regex(/^order_[A-Za-z0-9]+$/) }) }).optional() }) });
