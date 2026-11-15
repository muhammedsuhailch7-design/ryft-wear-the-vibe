import { createFileRoute, Link } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useShop } from "@/store/shop";

export const Route = createFileRoute("/_store/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Frequently Asked Questions | RYFT" },
      { name: "description", content: "Answers about Ryft products, sizes, courier delivery, payments and care." },
    ],
  }),
  component: FAQPage,
});

const FAQS = [
  {
    q: "Where is Ryft located and where do you ship?",
    a: "Ryft is based in Thalassery, Kerala, India (on Logan's Road near Old Bus Stand). We ship courier packages across every serviceable PIN code in India, including all major metros, tier-2, and tier-3 towns.",
  },
  {
    q: "How do I choose the correct belt size?",
    a: "Our belt sizes (30, 32, 34, 36, 38) correspond to your standard trouser waist size in inches. If you wear size 32 jeans, choose a 32 belt. For braided belts, the stretch weave allows the pin to fasten anywhere through the weave.",
  },
  {
    q: "Are the chains tarnish-resistant?",
    a: "Yes. Our Cuban and rope chains are crafted from surgical-grade 316L stainless steel (with optional vacuum-ion gold PVD coating). They do not rust, green your skin, or tarnish when exposed to sweat or water.",
  },
  {
    q: "What payment methods are supported?",
    a: "We accept UPI (GPay, PhonePe, Paytm, BHIM), Credit and Debit cards (Visa, MasterCard, RuPay), Net Banking, and Cash on Delivery (COD).",
  },
  {
    q: "How can I track my shipment?",
    a: "Once dispatched from Thalassery, you'll receive an SMS/email with a courier tracking ID (Blue Dart or Delhivery). You can also click 'Track order' in your Ryft Profile at any time to view real-time delivery milestones.",
  },
  {
    q: "What is your return policy?",
    a: "We offer 7-day hassle-free returns or size exchanges on all accessories in unworn condition with tags attached.",
  },
];

function FAQPage() {
  const settings = useShop((s) => s.storeSettings);

  return (
    <div className="container-page max-w-3xl py-10 md:py-16">
      <p className="eyebrow text-primary">Help & Answers</p>
      <h1 className="mt-2 font-display-italic text-5xl md:text-6xl text-secondary">
        Frequently Asked Questions
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Got questions about Ryft accessories, shipping from Thalassery, or sizing? We've got you covered.
      </p>

      <div className="mt-8">
        <Accordion type="single" collapsible className="w-full">
          {FAQS.map((faq, i) => (
            <AccordionItem key={i} value={`item-${i}`} className="border-b">
              <AccordionTrigger className="text-left font-semibold text-sm sm:text-base py-4 hover:text-primary">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <div className="mt-12 rounded-sm border bg-surface p-6 text-center">
        <h3 className="font-display-italic text-2xl text-secondary">Still have questions?</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Reach out to our local Thalassery team directly.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Button asChild size="sm">
            <a href={settings.whatsapp} target="_blank" rel="noreferrer">
              WhatsApp Us
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>
              Call {settings.phone}
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
