import { createFileRoute } from '@tanstack/react-router';
import { webhookSchema } from '@/lib/payment-verification';
export const Route = createFileRoute('/api/public/razorpay-webhook')({
  staticData: { sitemap: false }, server: { handlers: {
  POST: async ({ request }) => {
    if (Number(request.headers.get('content-length') ?? 0) > 65536) return new Response('Too large', { status: 413 });
    let parsed;
    try { const text = await request.text(); if (text.length > 65536) return new Response('Too large', { status: 413 }); parsed = webhookSchema.safeParse(JSON.parse(text)); } catch { return new Response('Invalid payload', { status: 400 }); }
    if (!parsed.success) return new Response('Invalid payload', { status: 400 });
    const id = parsed.data.payload.payment?.entity.order_id ?? parsed.data.payload.order?.entity.id;
    if (!id) return new Response('ok');
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: order, error } = await supabaseAdmin.from('orders').select('id').eq('razorpay_order_id', id).maybeSingle();
      if (error) throw error;
      if (!order) return new Response('ok');
      // The event is only a hint. The connected provider's authenticated API
      // independently proves the exact stored order and amount before any write.
      const { confirmPayment } = await import('@/lib/razorpay.server');
      await confirmPayment(order.id);
      return new Response('ok');
    } catch { return new Response('Verification unavailable', { status: 503 }); }
  },
} } });
