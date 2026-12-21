import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, RotateCcw, ShieldCheck, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useShop } from "@/store/shop";
import { formatINR } from "@/lib/pricing";

export const Route = createFileRoute("/_store/shipping-returns")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Shipping & Returns Policy — RYFT" },
      { name: "description", content: "Details on courier shipping across India and our 7-day hassle-free returns policy." },
      { property: "og:title", content: "Shipping & Returns Policy \u2014 RYFT" },
      { property: "og:description", content: "Details on courier shipping across India and our 7-day hassle-free returns policy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShippingReturnsPage,
});

function ShippingReturnsPage() {
  const settings = useShop((s) => s.storeSettings);

  return (
    <div className="container-page py-10 md:py-16">
      <div className="max-w-3xl mx-auto space-y-10">
        <div>
          <p className="eyebrow text-primary">Delivery & Policies</p>
          <h1 className="mt-2 font-display-italic text-5xl md:text-6xl text-secondary">
            Shipping & Returns
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Clear, transparent policies for courier deliveries from Thalassery across India.
          </p>
        </div>

        {/* Shipping Overview */}
        <section className="space-y-4">
          <h2 className="font-display-italic text-3xl text-secondary flex items-center gap-2">
            <Truck className="size-6 text-primary" /> Courier Shipping Across India
          </h2>
          <div className="rounded-sm border bg-card p-5 space-y-3 text-sm">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <p className="font-bold">Standard Courier</p>
                <p className="text-xs text-muted-foreground">Delivered via Blue Dart / Delhivery Surface (3–6 business days)</p>
              </div>
              <span className="font-bold text-primary">
                Free on orders above {formatINR(settings.freeShippingThreshold)} (else {formatINR(settings.standardShippingFee)})
              </span>
            </div>
            <div className="flex justify-between items-center pt-1">
              <div>
                <p className="font-bold">Express Priority Courier</p>
                <p className="text-xs text-muted-foreground">Priority air courier with 24-hr dispatch (1–3 business days)</p>
              </div>
              <span className="font-bold text-foreground">
                {formatINR(settings.expressShippingFee)}
              </span>
            </div>
          </div>

          <div className="text-xs text-muted-foreground space-y-2">
            <p>• Orders are dispatched Monday through Saturday from our central hub in Thalassery, Kerala.</p>
            <p>• Tracking IDs are generated and SMS/emailed as soon as the courier scans the package.</p>
            <p>• Deliveries to Kerala, Tamil Nadu, and Karnataka typically arrive within 2–3 days.</p>
          </div>
        </section>

        {/* Returns */}
        <section className="space-y-4">
          <h2 className="font-display-italic text-3xl text-secondary flex items-center gap-2">
            <RotateCcw className="size-6 text-primary" /> 7-Day Hassle-Free Returns
          </h2>
          <div className="rounded-sm border bg-card p-5 space-y-3 text-sm">
            <p className="leading-relaxed">
              We want you to love your accessory. If your belt sizing isn't perfect or the piece doesn't match your vibe, you can return or exchange it within <strong>7 days</strong> of delivery.
            </p>
            <div className="grid gap-2 sm:grid-cols-2 pt-2 text-xs">
              <div className="flex items-center gap-2">
                <Check className="size-4 text-emerald-600" /> Unworn and in original condition
              </div>
              <div className="flex items-center gap-2">
                <Check className="size-4 text-emerald-600" /> Tags and original Ryft packaging attached
              </div>
              <div className="flex items-center gap-2">
                <Check className="size-4 text-emerald-600" /> Free doorstep courier pickup in eligible pin codes
              </div>
              <div className="flex items-center gap-2">
                <Check className="size-4 text-emerald-600" /> Full refund to original payment or store credit
              </div>
            </div>
          </div>
        </section>

        {/* Contact info */}
        <div className="rounded-sm bg-surface p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-sm text-foreground">Have a question regarding your order?</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Our Thalassery support desk is ready to help via WhatsApp or phone.
            </p>
          </div>
          <Button asChild size="sm">
            <a href={settings.whatsapp} target="_blank" rel="noreferrer">
              Chat on WhatsApp
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
