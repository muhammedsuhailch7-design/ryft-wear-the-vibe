export type PaymentSession = { orderId: string; providerOrderId: string; keyId: string; amount: number; currency: string; testMode: boolean };
type CheckoutInstance = { open: () => void; on: (event: string, callback: (event: { error: { description: string } }) => void) => void };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => CheckoutInstance } }
let loading: Promise<void> | undefined;
async function loadCheckout() {
  if (window.Razorpay) return;
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'; script.async = true;
    script.onload = () => resolve(); script.onerror = () => { script.remove(); loading = undefined; reject(new Error('Payment window could not load. Please retry.')); };
    document.head.append(script);
  });
  await loading;
}
export async function openRazorpay(session: PaymentSession, contact: { email: string; name: string; phone: string }, onError: (message: string) => void) {
  await loadCheckout();
  const Checkout = window.Razorpay;
  if (!Checkout) throw new Error('Payment window is unavailable.');
  await new Promise<void>(resolve => {
    const popup = new Checkout({ key: session.keyId, order_id: session.providerOrderId, amount: session.amount, currency: session.currency, name: 'RYFT', description: session.testMode ? 'Test payment — no real money' : 'Wear the Vibe', prefill: { name: contact.name, email: contact.email, contact: contact.phone }, handler: () => resolve(), modal: { ondismiss: () => resolve() } });
    popup.on('payment.failed', event => onError(event.error.description));
    popup.open();
  });
}
