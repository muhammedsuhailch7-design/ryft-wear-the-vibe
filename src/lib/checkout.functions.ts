import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { checkoutSchema } from '@/lib/checkout-validation';
import type { CheckoutInput } from '@/lib/checkout-validation';
import type { Order } from '@/store/shop';
import { estimatedDelivery } from '@/lib/pricing';

export const submitCodOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: CheckoutInput) => checkoutSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc('submit_cod_order', {
      request_id: data.requestId, lines: data.lines, shipping_address: data.address,
      delivery_method: data.deliveryMethod, ...(data.couponCode ? { coupon_code: data.couponCode } : {}),
    });
    if (error) throw new Error(error.message);
    const order = result as unknown as Order;
    const eta = estimatedDelivery(new Date(order.createdAt), order.deliveryMethod);
    return { ...order, etaFrom: eta.from.toISOString(), etaTo: eta.to.toISOString() };
  });
