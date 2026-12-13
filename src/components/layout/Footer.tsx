import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";

import { useShop } from "@/store/shop";
import { Logo } from "./Logo";
import { NAV_LINKS } from "./nav";
import { NewsletterForm } from "./Newsletter";

const PAYMENTS = ["Cash on delivery"];

function ColTitle({ children }: { children: string }) {
  return <h3 className="eyebrow mb-4 text-highlight">{children}</h3>;
}

const linkCls = "text-sm text-secondary-foreground/80 transition-colors hover:text-highlight";

export function Footer() {
  const settings = useShop((s) => s.storeSettings);
  const categoryTiles = useShop((s) => s.categoryTiles);
  const categories = categoryTiles.filter((c) => c.visibleInMenu && c.active);

  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 md:py-16 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <Logo imgClassName="h-12 w-auto" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-secondary-foreground/80">
            {settings.footerAbout}
          </p>
          <div className="mt-5 flex gap-2">
            {[
              { icon: Instagram, label: "Instagram", href: settings.instagram.startsWith("http") ? settings.instagram : `https://instagram.com/${settings.instagram.replace("@", "")}` },
              { icon: Facebook, label: "Facebook", href: settings.facebook },
              { icon: Youtube, label: "YouTube", href: settings.youtube },
              { icon: MessageCircle, label: "WhatsApp", href: settings.whatsapp },
            ].filter((s) => s.href).map((s) => (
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
            <li>
              <Link to="/shop" className={linkCls}>
                All Accessories
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link to="/shop/$category" params={{ category: c.slug }} className={linkCls}>
                  {c.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/shop/$category" params={{ category: "new-arrivals" }} className={linkCls}>
                New Arrivals
              </Link>
            </li>
            <li>
              <Link to="/shop/$category" params={{ category: "sale" }} className="text-highlight font-medium hover:underline">
                Sale
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <ColTitle>Help</ColTitle>
          <ul className="space-y-2.5">
            <li><Link to="/about" className={linkCls}>About Ryft</Link></li>
            <li><Link to="/shipping-returns" className={linkCls}>Shipping & returns</Link></li>
            <li><Link to="/terms" className={linkCls}>Terms & Conditions</Link></li>
            <li><Link to="/privacy" className={linkCls}>Privacy Policy</Link></li>
            <li><Link to="/faq" className={linkCls}>FAQ</Link></li>
            <li><Link to="/profile" className={linkCls}>Track your order</Link></li>
            <li><a href={settings.whatsapp} target="_blank" rel="noreferrer" className={linkCls}>Chat on WhatsApp</a></li>
            <li><Link to="/admin" className="text-xs text-secondary-foreground/50 hover:text-highlight">Store Admin Panel</Link></li>
          </ul>
        </div>

        <div>
          <ColTitle>Visit the store</ColTitle>
          <address className="flex gap-3 text-sm not-italic leading-relaxed text-secondary-foreground/80">
            <MapPin className="mt-0.5 size-4 shrink-0 text-highlight" />
            <span>
              {settings.addressLines.map((l) => (
                <span key={l} className="block">{l}</span>
              ))}
            </span>
          </address>
          <div className="mt-3 space-y-2.5">
            <a href={`tel:${settings.phone.replace(/\s/g, "")}`} className={`flex items-center gap-3 ${linkCls}`}>
              <Phone className="size-4 shrink-0 text-highlight" /> {settings.phone}
            </a>
            {settings.email && (
              <a href={`mailto:${settings.email}`} className={`flex items-center gap-3 break-all ${linkCls}`}>
                <Mail className="size-4 shrink-0 text-highlight" /> {settings.email}
              </a>
            )}
          </div>
          <div className="mt-6">
            <ColTitle>Get the drop first</ColTitle>
            <NewsletterForm tone="dark" />
          </div>
        </div>
      </div>

      <div className="border-t border-secondary-foreground/15">
        <div className="container-page flex flex-col items-center justify-between gap-4 py-6 md:flex-row">
          <p className="text-xs text-secondary-foreground/60">{settings.copyrightText}</p>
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
