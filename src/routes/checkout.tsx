import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { ArrowLeft, Lock, Truck, CreditCard } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { LogoImage } from '@/components/layout/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { pageMeta } from '@/components/layout/PageMeta';
import { cartLines, cartSubtotal, useShop } from '@/store/shop';
import { formatINR, couponDiscount, shippingFee, estimatedDelivery, formatDate, type DeliveryMethod } from '@/lib/pricing';
import { useShippingRules } from '@/lib/shipping-rules';
import { deliveryAddressSchema } from '@/lib/checkout-validation';
import { submitCodOrder } from '@/lib/checkout.functions';
import { getPaymentAvailability, startOnlinePayment, confirmOnlinePayment } from '@/lib/razorpay.functions';
import { openRazorpay } from '@/lib/razorpay-checkout';
import { loadCustomerAccount } from '@/lib/customer-account';

export const Route = createFileRoute('/checkout')({
  staticData: { sitemap: false }, head: () => ({ ...pageMeta('Checkout — RYFT', 'Complete your RYFT accessories order with courier delivery across India.'), meta: [...pageMeta('Checkout — RYFT', 'Complete your RYFT accessories order with courier delivery across India.').meta, { name: 'robots', content: 'noindex' }] }), component: CheckoutPage });
const EMPTY_ADDRESS = { name: '', phone: '', pincode: '', address: '', city: '', state: 'Kerala', landmark: '' };
const STATES = ['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];

function CheckoutPage() {
  const navigate = useNavigate();
  const submitOrder = useServerFn(submitCodOrder);
  const startPayment = useServerFn(startOnlinePayment);
  const confirmPayment = useServerFn(confirmOnlinePayment);
  const availability = useServerFn(getPaymentAvailability);
  const [payment, setPayment] = useState<'cod' | 'razorpay'>('cod');
  const [paymentInfo, setPaymentInfo] = useState<{ available: boolean; testMode: boolean } | null>(null);
  useEffect(() => { void availability().then(setPaymentInfo).catch(() => setPaymentInfo({ available: false, testMode: false })); }, [availability]);
  const cart = useShop(s => s.cart);
  const products = useShop(s => s.products);
  const user = useShop(s => s.user);
  const ready = useShop(s => s.accountReady);
  const addresses = useShop(s => s.addresses);
  const coupons = useShop(s => s.coupons);
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [delivery, setDelivery] = useState<DeliveryMethod>('standard');
  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const submission = useRef(false);
  const requestId = useRef<string | null>(null);
  const prefilled = useRef(false);
  useEffect(() => {
    if (!ready || !user || prefilled.current) return;
    prefilled.current = true;
    const saved = addresses[0];
    setAddress(saved ? { name: saved.name, phone: saved.phone.replace(/^\+91\s*/, ''), pincode: saved.pincode, address: saved.address, city: saved.city, state: saved.state, landmark: saved.landmark ?? '' } : { ...EMPTY_ADDRESS, name: user.name, phone: user.phone.replace(/^\+91\s*/, '') });
  }, [ready, user, addresses]);
  const lines = cartLines(cart, products);
  const subtotal = cartSubtotal(cart, products);
  const coupon = coupons.find(c => c.code === couponCode && c.active);
  const discount = coupon ? couponDiscount(coupon, subtotal) : 0;
  const rules = useShippingRules();
  const shipping = shippingFee(subtotal, delivery, rules);
  const total = subtotal - discount + shipping;
  const eta = estimatedDelivery(new Date(), delivery);
  const update = (key: keyof typeof address, value: string) => setAddress(a => ({ ...a, [key]: value }));
  function applyCoupon() {
    const found = coupons.find(c => c.code === couponInput.trim().toUpperCase() && c.active);
    if (!found || (found.expiry && new Date(found.expiry) < new Date()) || subtotal < found.minOrder) { toast.error('Coupon is unavailable or minimum spend not reached.'); return; }
    setCouponCode(found.code); setCouponInput(''); toast.success('Coupon applied');
  }
  async function placeOrder(event: React.FormEvent) {
    event.preventDefault();
    if (submission.current || !user) return;
    const parsed = deliveryAddressSchema.safeParse(address);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message || 'Check your delivery address.'); return; }
    submission.current = true; setBusy(true);
    requestId.current ??= crypto.randomUUID();
    try {
      const data = { requestId: requestId.current, lines: lines.map(l => ({ productId: l.productId, color: l.color, ...(l.size ? { size: l.size } : {}), qty: l.qty })), address: parsed.data, deliveryMethod: delivery, ...(couponCode ? { couponCode } : {}) };
      if (payment === 'razorpay') {
        if (!paymentInfo?.available) throw new Error('Online payments are not set up yet.');
        const result = await startPayment({ data });
        useShop.setState(s => ({ orders: [result.order, ...s.orders.filter(o => o.id !== result.order.id)], cart: [], cartOpen: false }));
        try {
          if (result.session) await openRazorpay(result.session, { email: user.email, name: parsed.data.name, phone: parsed.data.phone }, text => toast.error(text));
          const verified = await confirmPayment({ data: { orderId: result.order.id } });
          useShop.setState(s => ({ orders: s.orders.map(o => o.id === verified.id ? verified : o) }));
          if (verified.paymentStatus === 'paid') toast.success(verified.paymentTestMode ? 'Test payment verified' : 'Payment verified');
        } catch (error) { toast.error(error instanceof Error ? error.message : 'Payment is pending. Check your order for updates.'); }
        await navigate({ to: '/order-confirmation/$orderId', params: { orderId: result.order.id } });
      } else {
        const order = await submitOrder({ data });
        useShop.setState(s => ({ orders: [order, ...s.orders.filter(o => o.id !== order.id)], cart: [], cartOpen: false }));
        toast.success('Order received');
        await navigate({ to: '/order-confirmation/$orderId', params: { orderId: order.id } });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not place your order. Please try again.');
      const account = await loadCustomerAccount().catch(() => null);
      if (account) useShop.setState({ orders: account.orders });
    }
    finally { submission.current = false; setBusy(false); }
  }
  return <div className="min-h-screen bg-background">
    <header className="sticky top-0 z-30 border-b bg-background"><div className="container-page flex h-16 items-center justify-between gap-3"><Link to="/" aria-label="RYFT home"><LogoImage className="h-9 w-auto" /></Link><span className="flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-4" /><span className="hidden sm:inline">Secure checkout</span></span><Link to="/cart" className="flex items-center gap-1 text-xs"><ArrowLeft className="size-4" />Back to cart</Link></div></header>
    <main className="container-page py-8 md:py-12">
      <h1 className="mb-8 font-display-italic text-4xl text-secondary">Checkout</h1>
      {!ready ? <p role="status">Loading your account…</p> : !lines.length ? <div className="py-12 text-center"><h2 className="font-display-italic text-3xl text-secondary">Your cart is empty</h2><Button asChild className="mt-6"><Link to="/shop">Shop accessories</Link></Button></div> : !user ? <div className="max-w-lg py-8"><h2 className="font-display-italic text-2xl text-secondary">Sign in to place your order</h2><p className="mt-2 text-sm text-muted-foreground">Keep your orders and delivery details together in your account.</p><Button asChild className="mt-6"><Link to="/login" onClick={() => sessionStorage.setItem('ryft-signin-next', '/checkout')}>Sign in to checkout</Link></Button></div> :
      <form onSubmit={placeOrder} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <fieldset disabled={busy} className="min-w-0 space-y-8">
          <section className="border-b pb-6"><h2 className="font-display-italic text-2xl text-secondary">1. Contact information</h2><p className="mt-3 break-words text-sm">{user.email}</p></section>
          <section className="border-b pb-8"><h2 className="mb-5 font-display-italic text-2xl text-secondary">2. Shipping address</h2>
            {addresses.length > 0 && <div className="mb-5"><Label htmlFor="saved-address">Saved address</Label><select id="saved-address" defaultValue={addresses[0]?.id} onChange={e => { const a = addresses.find(a => a.id === e.target.value); if (a) setAddress({ name:a.name, phone:a.phone, pincode:a.pincode,address:a.address,city:a.city,state:a.state,landmark:a.landmark??'' }); }} className="mt-1 h-11 w-full rounded-sm border bg-background px-3 text-sm">{addresses.map(a => <option key={a.id} value={a.id}>{a.label} — {a.city}</option>)}</select></div>}
            <div className="grid gap-4 sm:grid-cols-2">
              {(['name','phone','address','pincode','city','landmark'] as const).map(key => <div key={key} className={key === 'address' || key === 'name' ? 'sm:col-span-2' : ''}><Label htmlFor={key}>{({ name:'Full name',phone:'Phone number',address:'Street / Building / Flat',pincode:'PIN code',city:'City / Town',landmark:'Landmark (optional)' })[key]}</Label><Input id={key} value={address[key]} onChange={e => update(key,e.target.value)} required={key !== 'landmark'} type={key === 'phone' ? 'tel' : 'text'} inputMode={key === 'phone' || key === 'pincode' ? 'numeric' : 'text'} maxLength={key === 'pincode' ? 6 : key === 'phone' ? 10 : 300} pattern={key === 'pincode' ? '[1-9][0-9]{5}' : key === 'phone' ? '[6-9][0-9]{9}' : undefined} className="mt-1" /></div>)}
              <div><Label htmlFor="state">State / Union territory</Label><select id="state" value={address.state} onChange={e => update('state',e.target.value)} className="mt-1 h-10 w-full rounded-sm border bg-background px-3 text-sm">{STATES.map(state => <option key={state}>{state}</option>)}</select></div>
            </div>
          </section>
          <section className="border-b pb-8"><h2 className="mb-4 font-display-italic text-2xl text-secondary">3. Delivery method</h2><RadioGroup value={delivery} onValueChange={v => setDelivery(v as DeliveryMethod)}>{(['standard','express'] as const).map(method => <Label key={method} htmlFor={`delivery-${method}`} className="flex cursor-pointer items-center justify-between gap-3 border-b py-4"><span className="flex items-center gap-3"><RadioGroupItem id={`delivery-${method}`} value={method} /><Truck className="size-4" />{method === 'standard' ? 'Standard courier' : 'Express courier'}</span><span>{formatINR(shippingFee(subtotal, method, rules))}</span></Label>)}</RadioGroup><p className="mt-3 text-xs text-muted-foreground">Estimated delivery: {formatDate(eta.from)} – {formatDate(eta.to)}</p></section>
          <section><h2 className="mb-4 font-display-italic text-2xl text-secondary">4. Payment</h2>
            <RadioGroup value={payment} onValueChange={v => { if (v === 'cod' || v === 'razorpay') setPayment(v); }}>
              <Label htmlFor="payment-cod" className="flex cursor-pointer items-center gap-3 border-b py-4"><RadioGroupItem id="payment-cod" value="cod" /><Truck className="size-5 text-primary" /><span><span className="block font-semibold">Cash on delivery</span><span className="mt-1 block text-xs text-muted-foreground">Pay when your order arrives.</span></span></Label>
              <Label htmlFor="payment-razorpay" className="flex cursor-pointer items-center gap-3 border-b py-4"><RadioGroupItem id="payment-razorpay" value="razorpay" disabled={!paymentInfo?.available} /><CreditCard className="size-5 text-primary" /><span><span className="block font-semibold">Razorpay{paymentInfo?.testMode ? ' · Test mode' : ''}</span><span className="mt-1 block text-xs text-muted-foreground">{paymentInfo === null ? 'Checking availability…' : !paymentInfo.available ? 'Online payments are not set up yet.' : 'UPI, cards and net banking'}</span></span></Label>
            </RadioGroup>
            {payment === 'razorpay' && paymentInfo?.testMode && <p className="mt-3 text-xs text-muted-foreground">Test payment only — no real money will be collected.</p>}
          </section>
        </fieldset>
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start"><h2 className="border-b pb-4 font-display-italic text-2xl text-secondary">Order summary</h2><ul className="divide-y">{lines.map(l => <li key={l.key} className="flex items-center gap-3 py-4"><img src={l.product.images[0]} alt={l.product.name} className="h-20 w-16 shrink-0 object-cover" /><div className="min-w-0 flex-1"><p className="text-sm font-medium">{l.product.name}</p><p className="mt-1 text-xs text-muted-foreground">{l.qty} × {l.color}{l.size ? ` · ${l.size}` : ''}</p></div><span className="shrink-0 text-sm font-semibold">{formatINR(l.lineTotal)}</span></li>)}</ul>
          <div className="flex gap-2 border-t py-5">{couponCode ? <><span className="flex-1 text-sm text-primary">{couponCode}</span><Button type="button" variant="ghost" size="sm" onClick={() => setCouponCode(undefined)}>Remove</Button></> : <><Input aria-label="Coupon code" placeholder="Coupon code" value={couponInput} onChange={e => setCouponInput(e.target.value)} /><Button type="button" variant="secondary" onClick={applyCoupon}>Apply</Button></>}</div>
          <dl className="space-y-3 border-t py-5 text-sm">{[['Subtotal',subtotal],['Shipping',shipping],['Discount',-discount],['Total',total]].map(([label,value]) => <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className={label === 'Total' ? 'text-lg font-bold text-primary' : 'tabular-nums'}>{formatINR(Number(value))}</dd></div>)}</dl>
          <Button type="submit" size="lg" disabled={busy || (payment === 'razorpay' && !paymentInfo?.available)} className="w-full">{busy ? 'Preparing order…' : `${payment === 'razorpay' ? 'Pay with Razorpay' : 'Place order'} · ${formatINR(total)}`}</Button><p className="mt-3 text-center text-xs text-muted-foreground">{payment === 'cod' ? 'No online payment will be taken.' : paymentInfo?.testMode ? 'Test mode · No real money' : 'Secure payment through Razorpay'}</p>
        </aside>
      </form>}
    </main>
  </div>;
}
