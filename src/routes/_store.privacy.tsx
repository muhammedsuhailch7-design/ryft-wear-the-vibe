import { createFileRoute, Link } from "@tanstack/react-router";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/_store/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — RYFT" },
      { name: "description", content: "How RYFT handles customer accounts, order information, payments, browser storage and visitor analytics." },
      { property: "og:title", content: "Privacy Policy — RYFT" },
      { property: "og:description", content: "Learn how your information is used when shopping with RYFT." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://ryft-wear-the-vibe.lovable.app/privacy" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://ryft-wear-the-vibe.lovable.app/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const settings = useShop((s) => s.storeSettings);
  return (
    <div className="container-page py-10 md:py-16">
      <article className="mx-auto max-w-3xl space-y-8 text-sm leading-relaxed text-foreground">
        <header>
          <p className="eyebrow text-primary">Store policies</p>
          <h1 className="mt-2 font-display-italic text-5xl text-secondary md:text-6xl">Privacy Policy</h1>
          <p className="mt-3 text-muted-foreground">This policy explains how RYFT handles information when you browse, sign in, subscribe or place an order.</p>
        </header>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">1. Information you provide</h2>
          <p>We collect the details you submit, such as your name, email address, phone number, delivery addresses, saved favourites, order items and payment status. If you subscribe to our newsletter, we collect your email address. Messages you send us by phone or WhatsApp may include your contact details and order information.</p>
          <p>We use this information to sign you in, maintain your account, process orders, arrange delivery, answer requests and send updates you subscribe to. Please do not send card details, UPI PINs or one-time payment passwords to our support team.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">2. Storage & service providers</h2>
          <p>Customer accounts, addresses, favourites, orders and newsletter subscriptions are stored in Lovable Cloud. Our hosting and account services process the information needed to run the shop. Delivery providers receive the recipient and order details needed to deliver a parcel.</p>
          <p>When you open online checkout, Razorpay receives your name, email, phone number, payment amount and payment order reference. Payment credentials entered in its payment window are handled by Razorpay; our shop receives payment references and status, not your full card credentials or UPI PIN.</p>
          <p>See <a href="https://razorpay.com/privacy/" target="_blank" rel="noreferrer" className="text-primary underline">Razorpay’s privacy policy</a> for its data practices. When you follow WhatsApp or Instagram links, those services receive information under their own policies. Our pages also request fonts from Google Fonts, which receives connection information such as your IP address when those fonts load.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">3. Cookies & browser storage</h2>
          <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
          <p>The shop also uses browser storage to retain your guest cart, keep your account signed in and remember where to return after sign-in. Clearing browser storage can remove your guest cart or sign you out; your saved account records remain in Lovable Cloud.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">4. Visitor analytics</h2>
          <p>On our published site, Lovable’s analytics records pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and clicks on buttons and links. It uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors.</p>
          <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn’t identify you.</p>
          <p>Detailed analytics data is kept for 90 days and daily summaries for a year. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer" className="text-primary underline">Lovable’s privacy policy</a> explains how it handles it.</p>
        </section>
        <section className="space-y-3">
          <h2 className="font-display-italic text-3xl text-secondary">5. Retention & your requests</h2>
          <p>We retain customer and order information for account services, order fulfilment, support and applicable legal or recordkeeping obligations. You can update your profile and saved addresses in your account. Contact us to request access, correction or deletion of your information, or to stop newsletter messages. Some order records may need to be retained to meet legal obligations.</p>
        </section>
        <section className="space-y-3 rounded-sm border bg-card p-6">
          <h2 className="font-display-italic text-3xl text-secondary">6. Contact & policy updates</h2>
          <address className="not-italic">{settings.addressLines.join(", ")}</address>
          <p>For privacy questions, call <a className="text-primary underline" href={`tel:${settings.phone.replace(/\s/g, "")}`}>{settings.phone}</a> or <a className="text-primary underline" href={settings.whatsapp} target="_blank" rel="noreferrer">contact us on WhatsApp</a>.</p>
          <p>We may update this policy as our services change. Review this page for the current policy, and read our <Link to="/terms" className="text-primary underline">Terms & Conditions</Link> for shopping terms.</p>
        </section>
      </article>
    </div>
  );
}