import { createFileRoute, Link } from "@tanstack/react-router";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/_store/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions — RYFT" },
      { name: "description", content: "Terms for shopping with RYFT, including orders, payments, delivery and customer support." },
      { property: "og:title", content: "Terms & Conditions — RYFT" },
      { property: "og:description", content: "Read the terms for using the RYFT store and placing an order." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ryft-wear-the-vibe.lovable.app/terms" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://ryft-wear-the-vibe.lovable.app/terms" }],
  }),
  component: TermsPage,
});

function TermsPage() {
  const settings = useShop((s) => s.storeSettings);
  return (
    <div className="container-page py-10 md:py-16">
      <article className="mx-auto max-w-3xl space-y-8 text-sm leading-relaxed text-foreground">
        <header>
          <p className="eyebrow text-primary">Store policies</p>
          <h1 className="mt-2 font-display-italic text-5xl text-secondary md:text-6xl">Terms & Conditions</h1>
          <p className="mt-3 text-muted-foreground">These terms explain how to use the RYFT shop and place orders with us.</p>
        </header>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">1. Shopping with RYFT</h2>
          <p>By using this shop or placing an order, you agree to these terms. Provide accurate contact and delivery details and use the site lawfully. Do not misuse another person’s account or attempt to interfere with the shop.</p>
          <p>Keep access to your sign-in email secure. Contact us if you notice an order or account activity you do not recognise.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">2. Products, prices & orders</h2>
          <p>Prices are shown in Indian rupees (INR). Review your selected items, sizes, quantities, delivery charges and final total before placing an order. Product colours may look different on different screens.</p>
          <p>Orders are subject to availability and validation of prices, stock and any discount. An order record or pending payment is not proof that an online payment succeeded. If there is an availability or order issue, contact us for assistance.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">3. Payments</h2>
          <p>Use the payment options available at checkout. Cash-on-delivery orders are payable on delivery. Online payments are processed by Razorpay and are confirmed only after the payment provider verifies payment.</p>
          <p>A checkout labelled “Test payment” does not take real money. If a payment is interrupted or remains pending, open your order and check its payment status before trying again. Contact us about any debit that is not reflected in your order.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">4. Delivery, cancellations & returns</h2>
          <p>Read our <Link to="/shipping-returns" className="text-primary underline">Shipping & Returns policy</Link> for delivery information and return conditions. Delivery estimates may be affected by courier availability and circumstances outside our control.</p>
          <p>To request a cancellation, return, exchange or refund, contact us with your order reference. We will confirm the available options for your order; a request alone does not confirm a cancellation or refund. Nothing in these terms limits your rights under applicable consumer law.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">5. Privacy & external services</h2>
          <p>Our <Link to="/privacy" className="text-primary underline">Privacy Policy</Link> explains how we handle customer information. Payment services and external sites such as WhatsApp and Instagram have their own terms and privacy policies.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">6. Updates & applicable law</h2>
          <p>We may update these terms by publishing a revised version here. The terms presented when you place an order apply to that order. These terms are subject to applicable Indian law and do not exclude statutory consumer protections.</p>
        </section>
        <section className="space-y-3 rounded-sm border bg-card p-6">
          <h2 className="font-display-italic text-3xl text-secondary">Contact RYFT</h2>
          <address className="not-italic">{settings.addressLines.join(", ")}</address>
          <p>Call <a className="text-primary underline" href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a> or <a className="text-primary underline" href={settings.whatsapp} target="_blank" rel="noreferrer">contact us on WhatsApp</a>.</p>
        </section>
      </article>
    </div>
  );
}