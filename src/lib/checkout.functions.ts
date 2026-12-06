import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { checkoutSchema } from '@/lib/checkout-validation';
import type { CheckoutInput } from '@/lib/checkout-validation';
import type { Order } from '@/store/shop';

export const submitCodOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: CheckoutInput) => checkoutSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc('submit_cod_order', {
      request_id: data.requestId, lines: data.lines, shipping_address: data.address,
      delivery_method: data.deliveryMethod, ...(data.couponCode ? { coupon_code: data.couponCode } : {}),
    });
    if (error) throw new Error(error.message);
    return result as unknown as Order;
  });
