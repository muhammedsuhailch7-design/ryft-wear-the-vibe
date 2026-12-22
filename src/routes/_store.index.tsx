import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Instagram,
  PackageSearch,
  RotateCcw,
  ShieldCheck,
  Truck,
  Clock,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { NewsletterForm } from "@/components/layout/Newsletter";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductRow } from "@/components/product/ProductRow";
import { LogoImage } from "@/components/layout/Logo";
import { useShop, type HeroSlide } from "@/store/shop";
import { safeImageUrl } from "@/lib/placeholder";
import { tileImage } from "@/lib/categories";

export const Route = createFileRoute("/_store/")({
  staticData: { sitemap: true },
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

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Truck,
  RotateCcw,
  ShieldCheck,
  PackageSearch,
  Clock,
  Sparkles,
};

function Home() {
  const sections = useShop((s) => s.homepageSections);
  const heroSlidesRaw = useShop((s) => s.heroSlides);
  const categoryTilesRaw = useShop((s) => s.categoryTiles);
  const productsRaw = useShop((s) => s.products);
  const promoBanner = useShop((s) => s.promoBanner);
  const trustItemsRaw = useShop((s) => s.trustStrip);
  const gallery = useShop((s) => s.instagramGallery);
  const instagramHandle = useShop((s) => s.instagramHandle);
  const newArrivalsMode = useShop((s) => s.newArrivalsMode);
  const newArrivalIds = useShop((s) => s.newArrivalIds);
  const bestSellersMode = useShop((s) => s.bestSellersMode);
  const bestSellerIds = useShop((s) => s.bestSellerIds);

  const heroSlides = heroSlidesRaw.filter((slide) => slide.active);
  const products = productsRaw.filter((p) => p.isPublished);
  // A category with no picture of its own borrows its first product's; one with neither stays off the homepage.
  const categoryTiles = categoryTilesRaw
    .filter((c) => c.active)
    .map((c) => ({ ...c, image: tileImage(c, products) }))
    .filter((c) => c.image);
  const trustItems = trustItemsRaw.filter((t) => t.active);

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Compute New Arrivals
  const newArrivals =
    newArrivalsMode === "manual" && newArrivalIds.length > 0
      ? newArrivalIds.map((id) => products.find((p) => p.id === id)).filter((p): p is typeof products[0] => !!p)
      : [...products].sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.addedOn.localeCompare(a.addedOn));

  // Compute Best Sellers
  const bestSellers =
    bestSellersMode === "manual" && bestSellerIds.length > 0
      ? bestSellerIds.map((id) => products.find((p) => p.id === id)).filter((p): p is typeof products[0] => !!p)
      : [...products]
          .sort((a, b) => Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || b.popularity - a.popularity)
          .slice(0, 8);

  const visibleSections = [...sections].filter((s) => s.visible).sort((a, b) => a.order - b.order);

  const activeSlide: HeroSlide | undefined = heroSlides[activeSlideIndex] || heroSlides[0];

  return (
    <>
      {visibleSections.map((sec) => {
        switch (sec.id) {
          case "hero":
            if (!activeSlide) return null;
            return (
              <section
                key={sec.id}
                className="relative isolate h-[70svh] min-h-[480px] overflow-hidden md:h-[86vh] md:max-h-[860px]"
              >
                <picture className="absolute inset-0 -z-10 size-full">
                  {activeSlide.imageMobile && (
                    <source media="(max-width: 640px)" srcSet={activeSlide.imageMobile} />
                  )}
                  <img
                    src={safeImageUrl(activeSlide.imageDesktop, "Hero Banner 1920x800", 1920, 860)}
                    alt={activeSlide.headline}
                    width={1920}
                    height={1088}
                    fetchPriority="high"
                    className="size-full object-cover object-[72%_center]"
                  />
                </picture>
                <div className="bg-hero-overlay absolute inset-0 -z-10" />

                <div className="container-page flex h-full flex-col justify-end pb-12 text-overlay-foreground md:justify-center md:pb-0">
                  <p className="eyebrow animate-fade-up text-highlight">New season · Thalassery</p>
                  <h1 className="animate-fade-up mt-3 font-display-italic text-[19vw] leading-[0.85] [animation-delay:80ms] md:text-[9rem] lg:text-[11rem] whitespace-pre-line">
                    {activeSlide.headline}
                  </h1>
                  <p className="animate-fade-up mt-5 max-w-md text-sm leading-relaxed text-overlay-foreground/85 [animation-delay:160ms] md:text-base">
                    {activeSlide.subtext}
                  </p>
                  <div className="animate-fade-up mt-7 flex flex-wrap gap-3 [animation-delay:240ms]">
                    <Button asChild size="lg">
                      <Link to={activeSlide.primaryBtnLink as any}>
                        {activeSlide.primaryBtnText}
                      </Link>
                    </Button>
                    {activeSlide.secondaryBtnText && (
                      <Button asChild size="lg" variant="outline-light">
                        <Link to={activeSlide.secondaryBtnLink as any}>
                          {activeSlide.secondaryBtnText}
                        </Link>
                      </Button>
                    )}
                  </div>

                  {/* Multi-slide indicators */}
                  {heroSlides.length > 1 && (
                    <div className="mt-8 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => setActiveSlideIndex((i) => (i === 0 ? heroSlides.length - 1 : i - 1))}
                        className="grid size-8 place-items-center rounded-full bg-black/40 text-white hover:bg-black/60"
                      >
                        <ArrowLeft className="size-4" />
                      </button>
                      <div className="flex gap-1.5">
                        {heroSlides.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            aria-label={`Go to slide ${idx + 1}`}
                            onClick={() => setActiveSlideIndex(idx)}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === activeSlideIndex ? "w-6 bg-highlight" : "w-2 bg-white/40"
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => setActiveSlideIndex((i) => (i === heroSlides.length - 1 ? 0 : i + 1))}
                        className="grid size-8 place-items-center rounded-full bg-black/40 text-white hover:bg-black/60"
                      >
                        <ArrowRight className="size-4" />
                      </button>
                    </div>
                  )}
                </div>
              </section>
            );

          case "marquee":
            return (
              <div key={sec.id} className="overflow-hidden bg-primary py-3 text-highlight" aria-hidden>
                <div className="animate-marquee flex w-max gap-10 whitespace-nowrap font-display-italic text-xl">
                  {Array.from({ length: 2 }).map((_, k) => (
                    <div key={k} className="flex gap-10">
                      {[
                        "Wear the vibe",
                        "Belts",
                        "Caps",
                        "Wallets",
                        "Chains",
                        "Made for Kerala streets",
                        "Courier delivery across India",
                      ].map((t) => (
                        <span key={t} className="flex items-center gap-10">
                          {t} <LogoImage className="h-5 w-auto inline-block drop-shadow-sm select-none" />
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            );

          case "categories":
            return (
              <section key={sec.id} className="container-page py-12 md:py-20">
                <SectionHeading
                  eyebrow={sec.subtitle || "Shop by category"}
                  title={sec.title || "Pick your piece"}
                />
                <div className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
                  {categoryTiles.map((c) => (
                    <Link
                      key={c.slug}
                      to="/shop/$category"
                      params={{ category: c.slug }}
                      className="group relative block aspect-[3/4] overflow-hidden rounded-sm bg-surface"
                    >
                      <img
                        src={safeImageUrl(c.image, c.name, 896, 1152)}
                        alt={c.name}
                        width={896}
                        height={1152}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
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
            );

          case "newArrivals":
            return (
              <section key={sec.id} className="container-page pb-12 md:pb-20">
                <SectionHeading
                  eyebrow={sec.subtitle || "Just dropped"}
                  title={sec.title || "New Arrivals"}
                  action={
                    <Link
                      to="/shop/$category"
                      params={{ category: "new-arrivals" }}
                      className="eyebrow link-underline shrink-0 pb-1"
                    >
                      View all
                    </Link>
                  }
                />
                <ProductRow products={newArrivals} label={sec.title} />
              </section>
            );

          case "promoBanner":
            if (!promoBanner.active) return null;
            return (
              <section key={sec.id} className="container-page pb-12 md:pb-20">
                <div
                  className="grid overflow-hidden rounded-sm md:grid-cols-2"
                  style={{ backgroundColor: promoBanner.bgColor || "#B3232F" }}
                >
                  <div
                    className="flex flex-col justify-center px-6 py-10 md:px-12 lg:px-16"
                    style={{ color: promoBanner.textColor || "#FFFFFF" }}
                  >
                    <p className="eyebrow text-highlight">{promoBanner.eyebrow}</p>
                    <h2 className="mt-3 font-display-italic text-6xl md:text-7xl lg:text-8xl">
                      {promoBanner.title}
                    </h2>
                    <p className="mt-4 max-w-sm text-sm opacity-90">
                      {promoBanner.subtext}
                    </p>
                    <div className="mt-7">
                      <Button asChild variant="highlight" size="lg">
                        <Link to={promoBanner.buttonLink as any}>
                          {promoBanner.buttonText} <ArrowRight />
                        </Link>
                      </Button>
                    </div>
                  </div>
                  <div className="relative aspect-square bg-surface md:aspect-auto">
                    <img
                      src={safeImageUrl(promoBanner.image, "Promo Banner 1024x1024", 1024, 1024)}
                      alt={promoBanner.title}
                      width={1024}
                      height={1024}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  </div>
                </div>
              </section>
            );

          case "bestSellers":
            return (
              <section key={sec.id} className="container-page pb-12 md:pb-20">
                <SectionHeading
                  eyebrow={sec.subtitle || "Most loved"}
                  title={sec.title || "Best Sellers"}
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
            );

          case "trustStrip":
            return (
              <section key={sec.id} className="border-y bg-surface">
                <ul className="container-page grid grid-cols-2 gap-6 py-8 md:grid-cols-4 md:py-10">
                  {trustItems.map((t) => {
                    const IconComponent = ICON_MAP[t.icon] || Truck;
                    return (
                      <li key={t.id} className="flex flex-col items-center gap-2 text-center md:flex-row md:text-left">
                        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary text-highlight">
                          <IconComponent className="size-5" />
                        </span>
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.12em] text-secondary">{t.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{t.text}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );

          case "instagramGallery":
            return (
              <section key={sec.id} className="container-page py-12 md:py-20">
                <SectionHeading
                  eyebrow={instagramHandle}
                  title={sec.title || "Seen on the street"}
                  action={
                    <a
                      href={`https://instagram.com/${instagramHandle.replace("@", "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="eyebrow link-underline flex shrink-0 items-center gap-1.5 pb-1"
                    >
                      <Instagram className="size-4" /> Follow
                    </a>
                  }
                />
                <div className="grid grid-cols-3 gap-1.5 md:grid-cols-6 md:gap-3">
                  {gallery.map((item, i) => (
                    <a
                      key={item.id || i}
                      href={item.link || `https://instagram.com/${instagramHandle.replace("@", "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group relative block aspect-square overflow-hidden rounded-sm bg-surface"
                    >
                      <img
                        src={safeImageUrl(item.image, `Gallery photo ${i + 1}`, 600, 600)}
                        alt="Ryft customer style post"
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <span className="absolute inset-0 grid place-items-center bg-overlay/0 text-overlay-foreground opacity-0 transition-all group-hover:bg-overlay/40 group-hover:opacity-100">
                        <Instagram className="size-6" />
                      </span>
                    </a>
                  ))}
                </div>
              </section>
            );

          case "newsletter":
            return (
              <section key={sec.id} className="bg-highlight">
                <div className="container-page grid items-center gap-6 py-12 md:grid-cols-2 md:py-16">
                  <div>
                    <h2 className="font-display-italic text-5xl text-secondary md:text-6xl">
                      {sec.title || "Join the crew"}
                    </h2>
                    <p className="mt-2 max-w-md text-sm text-secondary">
                      {sec.subtitle || "First dibs on new drops, members-only offers and 10% off your first order."}
                    </p>
                  </div>
                  <NewsletterForm />
                </div>
              </section>
            );

          default:
            return null;
        }
      })}
    </>
  );
}
