import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { CreditCard, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { confirmOnlinePayment, resumeOnlinePayment } from '@/lib/razorpay.functions';
import { openRazorpay } from '@/lib/razorpay-checkout';
import { formatINR } from '@/lib/pricing';
import { useShop, type Order } from '@/store/shop';

export function PendingPayment({ order }: { order: Order }) {
  const confirm = useServerFn(confirmOnlinePayment);
  const resume = useServerFn(resumeOnlinePayment);
  const user = useShop(s => s.user);
  const [busy, setBusy] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [message, setMessage] = useState('Payment is awaiting confirmation.');
  const checking = useRef(false);
  function save(updated: Order) {
    useShop.setState(s => ({ orders: s.orders.map(o => o.id === updated.id ? updated : o) }));
    if (updated.paymentStatus === 'paid') toast.success(updated.paymentTestMode ? 'Test payment verified' : 'Payment verified');
    else setMessage('Payment is still pending. No confirmed payment has been received.');
    return updated;
  }
  async function check() {
    if (checking.current) return null;
    checking.current = true;
    setCheckingStatus(true);
    try { return save(await confirm({ data: { orderId: order.id } })); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Payment could not be checked. Please retry.'); return null; }
    finally { checking.current = false; setCheckingStatus(false); }
  }
  useEffect(() => {
    void check();
    const onFocus = () => { void check(); };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
    // Recheck the stored order when this pending-order screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id]);
  async function pay() {
    if (!user || busy || checking.current) return;
    setBusy(true);
    try {
      const verified = await check();
      if (!verified || verified.paymentStatus === 'paid') return;
      const result = await resume({ data: { orderId: order.id } });
      save(result.order);
      if (result.session) {
        await openRazorpay(result.session, { email: user.email, name: order.address.name, phone: order.address.phone }, text => toast.error(text));
        await check();
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Payment could not be opened. Please retry.'); }
    finally { setBusy(false); }
  }
  return <section className="mt-6 border-y py-5" aria-label="Pending payment">
    <p role="status" className="text-sm text-muted-foreground">{message}</p>
    <div className="mt-4 flex flex-wrap gap-3">
      <Button disabled={busy || checkingStatus} onClick={() => void pay()}><CreditCard className="size-4" />{busy || checkingStatus ? 'Checking payment…' : `Pay now · ${formatINR(order.total)}`}</Button>
      <Button variant="outline" disabled={busy || checkingStatus} onClick={() => void check()}><RefreshCw className="size-4" />Check payment status</Button>
    </div>
  </section>;
}