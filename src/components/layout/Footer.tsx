import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";

import logo from "@/assets/ryft-logo.png.asset.json";
import { NAV_LINKS, STORE } from "./nav";
import { NewsletterForm } from "./Newsletter";

const PAYMENTS = ["UPI", "VISA", "Mastercard", "RuPay", "Net Banking", "COD"];

function ColTitle({ children }: { children: string }) {
  return <h3 className="eyebrow mb-4 text-highlight">{children}</h3>;
}

const linkCls = "text-sm text-secondary-foreground/80 transition-colors hover:text-highlight";

export function Footer() {
  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 md:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <img src={logo.url} alt="Ryft — Wear the Vibe" className="h-14 w-auto" loading="lazy" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-secondary-foreground/80">
            Ryft is Thalassery's home for streetwear accessories — belts, caps, wallets and chains picked to match your vibe, delivered anywhere in India.
          </p>
          <div className="mt-5 flex gap-2">
            {[
              { icon: Instagram, label: "Instagram", href: "https://instagram.com" },
              { icon: Facebook, label: "Facebook", href: "https://facebook.com" },
              { icon: Youtube, label: "YouTube", href: "https://youtube.com" },
              { icon: MessageCircle, label: "WhatsApp", href: STORE.whatsapp },
            ].map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                className="grid size-10 place-items-center rounded-full border border-secondary-foreground/25 transition hover:border-highlight hover:bg-highlight hover:text-highlight-foreground"
              >
                <s.icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <ColTitle>Shop</ColTitle>
          <ul className="space-y-2.5">
            {NAV_LINKS.map((l) => (
              <li key={l.collection}>
                <Link to="/shop/$category" params={{ category: l.collection }} className={linkCls}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <ColTitle>Help</ColTitle>
          <ul className="space-y-2.5">
            <li><Link to="/about" className={linkCls}>About Ryft</Link></li>
            <li><Link to="/shipping-returns" className={linkCls}>Shipping & returns</Link></li>
            <li><Link to="/faq" className={linkCls}>FAQ</Link></li>
            <li><Link to="/profile" search={{ tab: "orders" }} className={linkCls}>Track your order</Link></li>
            <li><a href={STORE.whatsapp} target="_blank" rel="noreferrer" className={linkCls}>Chat on WhatsApp</a></li>
          </ul>
        </div>

        <div>
          <ColTitle>Visit the store</ColTitle>
          <address className="flex gap-3 text-sm not-italic leading-relaxed text-secondary-foreground/80">
            <MapPin className="mt-0.5 size-4 shrink-0 text-highlight" />
            <span>{STORE.address.map((l) => <span key={l} className="block">{l}</span>)}</span>
          </address>
          <a href={`tel:${STORE.phone.replace(/\s/g, "")}`} className={`mt-3 flex items-center gap-3 ${linkCls}`}>
            <Phone className="size-4 text-highlight" /> {STORE.phone}
          </a>
          <div className="mt-6">
            <ColTitle>Get the drop first</ColTitle>
            <NewsletterForm tone="dark" />
          </div>
        </div>
      </div>

      <div className="border-t border-secondary-foreground/15">
        <div className="container-page flex flex-col items-center justify-between gap-4 py-6 md:flex-row">
          <p className="text-xs text-secondary-foreground/60">© 2026 Ryft, Thalassery. All rights reserved.</p>
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Accepted payment methods">
            {PAYMENTS.map((p) => (
              <li key={p} className="rounded-sm bg-secondary-foreground px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-secondary">
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
