import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MapPin, Sparkles, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/_store/about")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "About Ryft — Thalassery Streetwear Accessories" },
      { name: "description", content: "Learn about Ryft: Thalassery, Kerala's premier streetwear accessories brand. Wear the Vibe." },
      { property: "og:title", content: "About Ryft \u2014 Thalassery Streetwear Accessories" },
      { property: "og:description", content: "Learn about Ryft: Thalassery, Kerala's premier streetwear accessories brand. Wear the Vibe." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const settings = useShop((s) => s.storeSettings);

  return (
    <div className="container-page py-10 md:py-16">
      <div className="max-w-3xl mx-auto">
        <p className="eyebrow text-primary">Our Story</p>
        <h1 className="mt-2 font-display-italic text-5xl md:text-7xl text-secondary">
          Wear the <span className="text-highlight">Vibe</span>
        </h1>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground sm:text-base">
          <p className="text-foreground font-medium text-lg">
            Born on the vibrant streets of Thalassery, Kerala, <strong>RYFT</strong> was founded to bridge the gap between street culture and everyday accessories.
          </p>

          <p>
            Whether it's the right full-grain leather belt that anchors your fit, a crisp structured trucker or snapback cap that finishes your look, or a chunky stainless steel Cuban chain that commands attention, we believe accessories aren't an afterthought — they define the entire aesthetic.
          </p>

          <div className="my-8 rounded-sm border bg-surface p-6 sm:p-8">
            <h2 className="font-display-italic text-3xl text-secondary">Our Thalassery Roots</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Located near Axis Bank in New Complex, Graphe Tower, 1st Floor, our Thalassery store is an open house for everyone who loves urban style. While our heritage is grounded in Northern Kerala's coast, our couriers deliver daily to all corners of India — from Mumbai and Bengaluru to Delhi and Kolkata.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-secondary">
              <MapPin className="size-4 text-primary" />
              <span>{settings.addressLines.join(", ")}</span>
            </div>
          </div>

          <h2 className="font-display-italic text-3xl text-secondary pt-4">The Ryft Philosophy</h2>
          <ul className="grid gap-4 sm:grid-cols-2 pt-2">
            <li className="rounded border bg-card p-4">
              <h3 className="font-bold text-sm text-foreground">Premium Materials</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Top-grain leather, surgical-grade 316L stainless steel, heavy cotton canvas, and durable brass hardware.
              </p>
            </li>
            <li className="rounded border bg-card p-4">
              <h3 className="font-bold text-sm text-foreground">Clean, Bold Design</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Sharp proportions inspired by modern international streetwear and athletic condensed typography.
              </p>
            </li>
            <li className="rounded border bg-card p-4">
              <h3 className="font-bold text-sm text-foreground">Honest Pricing in ₹</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Direct-to-consumer luxury accessories ranging from ₹399 to ₹2,499 with no inflated markups.
              </p>
            </li>
            <li className="rounded border bg-card p-4">
              <h3 className="font-bold text-sm text-foreground">Pan-India Courier Service</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Standard and express courier delivery across all Indian pin codes with live tracking.
              </p>
            </li>
          </ul>
        </div>

        <div className="mt-12 flex flex-wrap gap-4 border-t pt-8">
          <Button asChild size="lg">
            <Link to="/shop">
              Shop Accessories <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <a href={settings.whatsapp} target="_blank" rel="noreferrer">
              Message Us on WhatsApp
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
