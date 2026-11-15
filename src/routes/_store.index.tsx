import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Instagram, PackageSearch, RotateCcw, ShieldCheck, Truck } from "lucide-react";

import heroImg from "@/assets/hero.jpg";
import promoCaps from "@/assets/promo-caps.jpg";
import flatlay from "@/assets/flatlay.jpg";
import friends from "@/assets/gallery-friends.jpg";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { NewsletterForm } from "@/components/layout/Newsletter";
import { STORE } from "@/components/layout/nav";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductRow } from "@/components/product/ProductRow";
import { CATEGORIES, PRODUCTS } from "@/data/products";

export const Route = createFileRoute("/_store/")({
  head: () => ({
    meta: [
      { title: "RYFT — Wear the Vibe | Belts, Caps, Wallets & Chains" },
      {
        name: "description",
        content: "Shop streetwear accessories from Ryft, Thalassery — belts, caps, wallets and chains. Free shipping across India above ₹999.",
      },
      { property: "og:title", content: "RYFT — Wear the Vibe" },
      { property: "og:description", content: "Streetwear belts, caps, wallets and chains from Thalassery, Kerala. Delivered across India." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const newArrivals = [...PRODUCTS].sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.addedOn.localeCompare(a.addedOn));
const bestSellers = [...PRODUCTS].sort((a, b) => b.popularity - a.popularity).slice(0, 8);

const TRUST = [
  { icon: Truck, title: "Free shipping", text: "On orders above ₹999" },
  { icon: RotateCcw, title: "Easy returns", text: "7-day hassle-free returns" },
  { icon: ShieldCheck, title: "Secure payment", text: "UPI, cards, net banking & COD" },
  { icon: PackageSearch, title: "Order tracking", text: "Live updates till your door" },
];

const GALLERY = [friends, CATEGORIES[2].image, flatlay, CATEGORIES[3].image, promoCaps, CATEGORIES[1].image];

function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate h-[78svh] min-h-[520px] overflow-hidden md:h-[86vh] md:max-h-[860px]">
        <img
          src={heroImg}
          alt="Young man in black streetwear wearing a Ryft snapback, cuban chain and leather belt"
          width={1920}
          height={1088}
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full object-cover object-[72%_center]"
        />
        <div className="bg-hero-overlay absolute inset-0 -z-10" />
        <div className="container-page flex h-full flex-col justify-end pb-12 text-overlay-foreground md:justify-center md:pb-0">
          <p className="eyebrow animate-fade-up text-highlight">New season · Thalassery</p>
          <h1 className="animate-fade-up mt-3 font-display-italic text-[19vw] leading-[0.85] [animation-delay:80ms] md:text-[9rem] lg:text-[11rem]">
            Wear
            <br />
            the <span className="text-highlight">vibe</span>
          </h1>
          <p className="animate-fade-up mt-5 max-w-md text-sm leading-relaxed text-overlay-foreground/85 [animation-delay:160ms] md:text-base">
            Belts, caps, wallets and chains built for the street — picked in Thalassery, shipped anywhere in India.
          </p>
          <div className="animate-fade-up mt-7 flex flex-wrap gap-3 [animation-delay:240ms]">
            <Button asChild size="lg">
              <Link to="/shop/$category" params={{ category: "new-arrivals" }}>
                Shop New Arrivals
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline-light">
              <Link to="/shop/$category" params={{ category: "belts" }}>
                Shop Belts
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden bg-primary py-3 text-highlight" aria-hidden>
        <div className="animate-marquee flex w-max gap-10 whitespace-nowrap font-display-italic text-xl">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex gap-10">
              {["Wear the vibe", "Belts", "Caps", "Wallets", "Chains", "Made for Kerala streets", "Ships across India"].map((t) => (
                <span key={t} className="flex items-center gap-10">
                  {t} <span className="text-primary-foreground">★</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <section className="container-page py-12 md:py-20">
        <SectionHeading eyebrow="Shop by category" title="Pick your piece" />
        <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              to="/shop/$category"
              params={{ category: c.slug }}
              className="group relative block aspect-[3/4] overflow-hidden rounded-sm bg-surface"
            >
              <img src={c.image} alt={c.name} width={896} height={1152} loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="bg-tile-overlay absolute inset-0" />
              <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-overlay-foreground md:inset-x-5 md:bottom-5">
                <div className="min-w-0">
                  <h3 className="font-display-italic text-3xl md:text-5xl">{c.name}</h3>
                  <p className="mt-1 hidden text-xs text-overlay-foreground/80 sm:block">{c.blurb}</p>
                </div>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-overlay-foreground text-foreground transition-colors group-hover:bg-highlight group-hover:text-highlight-foreground">
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* New arrivals */}
      <section className="container-page pb-12 md:pb-20">
        <SectionHeading
          eyebrow="Just dropped"
          title="New Arrivals"
          action={
            <Link to="/shop/$category" params={{ category: "new-arrivals" }} className="eyebrow link-underline shrink-0 pb-1">
              View all
            </Link>
          }
        />
        <ProductRow products={newArrivals} label="New arrivals" />
      </section>

      {/* Promo split */}
      <section className="container-page pb-12 md:pb-20">
        <div className="grid overflow-hidden rounded-sm md:grid-cols-2">
          <div className="flex flex-col justify-center bg-primary px-6 py-10 text-primary-foreground md:px-12 lg:px-16">
            <p className="eyebrow text-highlight">Limited time · Caps week</p>
            <h2 className="mt-3 font-display-italic text-6xl md:text-7xl lg:text-8xl">
              Flat <span className="text-highlight">20%</span>
              <br /> off caps
            </h2>
            <p className="mt-4 max-w-sm text-sm text-primary-foreground/85">
              Snapbacks, dad caps and truckers — prices already slashed, no code needed.
            </p>
            <div className="mt-7">
              <Button asChild variant="highlight" size="lg">
                <Link to="/shop/$category" params={{ category: "caps" }}>
                  Shop caps <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
          <div className="relative aspect-square bg-highlight md:aspect-auto">
            <img src={promoCaps} alt="Smiling man wearing a navy trucker cap" width={1024} height={1024} loading="lazy" className="size-full object-cover" />
          </div>
        </div>
      </section>

      {/* Best sellers */}
      <section className="container-page pb-12 md:pb-20">
        <SectionHeading
          eyebrow="Most loved"
          title="Best Sellers"
          action={
            <Link to="/shop" className="eyebrow link-underline shrink-0 pb-1">
              Shop all
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y bg-surface">
        <ul className="container-page grid grid-cols-2 gap-6 py-8 md:grid-cols-4 md:py-10">
          {TRUST.map((t) => (
            <li key={t.title} className="flex flex-col items-center gap-2 text-center md:flex-row md:text-left">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary text-highlight">
                <t.icon className="size-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-secondary">{t.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{t.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Instagram gallery */}
      <section className="container-page py-12 md:py-20">
        <SectionHeading
          eyebrow={STORE.instagram}
          title="Seen on the street"
          action={
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="eyebrow link-underline flex shrink-0 items-center gap-1.5 pb-1">
              <Instagram className="size-4" /> Follow
            </a>
          }
        />
        <div className="grid grid-cols-3 gap-1.5 md:grid-cols-6 md:gap-3">
          {GALLERY.map((src, i) => (
            <a key={i} href="https://instagram.com" target="_blank" rel="noreferrer" className="group relative block aspect-square overflow-hidden rounded-sm bg-surface">
              <img src={src} alt="Ryft customer style post" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <span className="absolute inset-0 grid place-items-center bg-overlay/0 text-overlay-foreground opacity-0 transition-all group-hover:bg-overlay/40 group-hover:opacity-100">
                <Instagram className="size-6" />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-highlight">
        <div className="container-page grid items-center gap-6 py-12 md:grid-cols-2 md:py-16">
          <div>
            <h2 className="font-display-italic text-5xl text-secondary md:text-6xl">Join the crew</h2>
            <p className="mt-2 max-w-md text-sm text-secondary">
              First dibs on new drops, members-only offers and 10% off your first order.
            </p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
