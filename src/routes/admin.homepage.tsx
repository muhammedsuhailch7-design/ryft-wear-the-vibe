import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { publishHomepageSettings } from "@/lib/site-settings";
import { onPreviewReady, PREVIEW_URL, sendPreviewDraft } from "@/lib/homepage-preview";
import { UrlPicker } from "@/components/admin/UrlPicker";
import { LogoImage } from "@/components/layout/Logo";
import {
  DEFAULT_MARQUEE_TEXTS,
  useShop,
  type CategoryTile,
  type HeroSlide,
  type HomepageSection,
  type TrustItem,
} from "@/store/shop";

export const Route = createFileRoute("/admin/homepage")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Homepage Manager — RYFT Admin" },
      { name: "description", content: "Manage homepage manager for the RYFT fashion accessories store." },
      { property: "og:title", content: "Homepage Manager \u2014 RYFT Admin" },
      { property: "og:description", content: "Manage homepage manager for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminHomepageManager,
});

// The editor copies the saved values into its form when it opens. Wait until they have loaded, or
// saving could publish the built-in defaults over the real ones.
function AdminHomepageManager() {
  const ready = useShop((s) => s.catalogReady);
  if (!ready) return <div className="container-page py-16" role="status">Loading homepage…</div>;
  return <AdminHomepageEditor />;
}

function AdminHomepageEditor() {
  const shop = useShop();

  // Announcement state
  const [announcementEnabled, setAnnouncementEnabled] = useState(shop.announcement.enabled);
  const [announcementText, setAnnouncementText] = useState(shop.announcement.text);
  const [announcementLink, setAnnouncementLink] = useState(shop.announcement.link || "/shop");

  // Hero Slides
  const [slides, setSlides] = useState<HeroSlide[]>(shop.heroSlides);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [isSlideModalOpen, setIsSlideModalOpen] = useState(false);

  // Category Tiles
  const [categoryTiles, setCategoryTiles] = useState<CategoryTile[]>(shop.categoryTiles);
  const [editingCat, setEditingCat] = useState<CategoryTile | null>(null);
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);

  // Sections
  const [sections, setSections] = useState<HomepageSection[]>(shop.homepageSections);

  // Curation
  const [newArrivalsMode, setNewArrivalsMode] = useState(shop.newArrivalsMode);
  const [newArrivalIds, setNewArrivalIds] = useState<string[]>(shop.newArrivalIds);
  const [bestSellersMode, setBestSellersMode] = useState(shop.bestSellersMode);
  const [bestSellerIds, setBestSellerIds] = useState<string[]>(shop.bestSellerIds);

  // Promo Banner
  const [promoBanner, setPromoBanner] = useState(shop.promoBanner);

  // Trust Strip
  const [trustItems, setTrustItems] = useState<TrustItem[]>(shop.trustStrip);
  const [marqueeTexts, setMarqueeTexts] = useState<string[]>(shop.marqueeTexts ?? DEFAULT_MARQUEE_TEXTS);

  // Instagram Gallery
  const [gallery, setGallery] = useState(shop.instagramGallery);
  const [instaHandle, setInstaHandle] = useState(shop.instagramHandle);

  // Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const previewFrame = useRef<HTMLIFrameElement>(null);

  // What the storefront would look like with the current, unsaved edits.
  const draft = useMemo(
    () => ({
      announcement: { enabled: announcementEnabled, text: announcementText, link: announcementLink },
      heroSlides: slides,
      categoryTiles,
      homepageSections: sections,
      promoBanner,
      trustStrip: trustItems,
      marqueeTexts: marqueeTexts.map((t) => t.trim()).filter(Boolean),
      instagramGallery: gallery,
      instagramHandle: instaHandle,
      newArrivalsMode,
      newArrivalIds,
      bestSellersMode,
      bestSellerIds,
    }),
    [announcementEnabled, announcementText, announcementLink, slides, categoryTiles, sections, promoBanner, trustItems, marqueeTexts, gallery, instaHandle, newArrivalsMode, newArrivalIds, bestSellersMode, bestSellerIds],
  );
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    if (!previewOpen) return;
    return onPreviewReady(() => previewFrame.current, () => sendPreviewDraft(previewFrame.current, draftRef.current));
  }, [previewOpen]);

  useEffect(() => {
    if (!previewOpen) return;
    const t = window.setTimeout(() => sendPreviewDraft(previewFrame.current, draft), 150);
    return () => window.clearTimeout(t);
  }, [previewOpen, draft]);

  // Save All Changes
  const handleResetToDefault = () => {
  if (window.confirm('Reset homepage to default settings? This will discard all unsaved changes.')) {
    shop.resetToDefaults();
    // Reload to sync state with defaults
    window.location.reload();
  }
};

const handleSaveAndPublish = async () => {
    shop.updateAnnouncement({
      enabled: announcementEnabled,
      text: announcementText,
      link: announcementLink,
    });
    shop.updateHeroSlides(slides);
    shop.updateCategoryTiles(categoryTiles);
    shop.updateHomepageSections(sections);
    shop.setCurationMode("newArrivals", newArrivalsMode, newArrivalIds);
    shop.setCurationMode("bestSellers", bestSellersMode, bestSellerIds);
    shop.updatePromoBanner(promoBanner);
    shop.updateTrustStrip(trustItems);
    shop.updateMarqueeTexts(marqueeTexts.map((t) => t.trim()).filter(Boolean));
    shop.updateInstagramGallery(gallery, instaHandle);

    try {
      await publishHomepageSettings();
      toast.success("Homepage published successfully!", {
        description: "All changes are now live on the customer storefront.",
      });
    } catch (error) {
      toast.error("Could not publish the homepage", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  };

  // Hero slide helpers
  const handleOpenAddSlide = () => {
    setEditingSlide({
      id: `hero-${Date.now()}`,
      imageDesktop: "",
      imageMobile: "",
      headline: "Wear\nthe vibe",
      subtext: "Streetwear accessories picked in Thalassery, delivered across India.",
      primaryBtnText: "Shop New Arrivals",
      primaryBtnLink: "/shop/new-arrivals",
      secondaryBtnText: "Shop Belts",
      secondaryBtnLink: "/shop/belts",
      active: true,
    });
    setIsSlideModalOpen(true);
  };

  const handleSaveSlide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlide) return;

    if (slides.some((s) => s.id === editingSlide.id)) {
      setSlides(slides.map((s) => (s.id === editingSlide.id ? editingSlide : s)));
    } else {
      setSlides([...slides, editingSlide]);
    }
    setIsSlideModalOpen(false);
    toast.success("Hero slide saved");
  };

  const moveSlide = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= slides.length) return;
    const copy = [...slides];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setSlides(copy);
  };

  // Category tile helpers
  const handleOpenAddCat = () => {
    setEditingCat({
      id: `cat-${Date.now()}`,
      slug: "new-category",
      name: "New Category",
      image: "",
      blurb: "Hand-picked streetwear pieces",
      visibleInMenu: true,
      active: true,
    });
    setIsCatModalOpen(true);
  };

  const handleSaveCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat) return;

    if (categoryTiles.some((c) => c.id === editingCat.id)) {
      setCategoryTiles(categoryTiles.map((c) => (c.id === editingCat.id ? editingCat : c)));
    } else {
      setCategoryTiles([...categoryTiles, editingCat]);
    }
    setIsCatModalOpen(false);
    toast.success("Category tile saved");
  };

  const moveCat = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= categoryTiles.length) return;
    const copy = [...categoryTiles];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setCategoryTiles(copy);
  };

  // Section ordering helpers
  const moveSection = (index: number, direction: "up" | "down") => {
    const sorted = [...sections].sort((a, b) => a.order - b.order);
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= sorted.length) return;

    const currentOrder = sorted[index].order;
    const targetOrder = sorted[target].order;

    sorted[index].order = targetOrder;
    sorted[target].order = currentOrder;

    setSections([...sorted]);
  };

  return (
    <div className="p-5 md:p-8 space-y-6">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Homepage Manager
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Full control over every section, banner, carousel, and text on the storefront landing page.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
            className="text-xs gap-1.5"
          >
            <Eye className="size-3.5" /> Live Preview
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetToDefault}
            className="text-xs gap-1.5 border-destructive text-destructive hover:bg-destructive/10"
          >
            <RefreshCw className="size-3.5" /> Reset to Default
          </Button>

          <Button
            type="button"
            onClick={handleSaveAndPublish}
            size="sm"
            className="bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs uppercase tracking-wider gap-1.5 shadow-sm"
          >
            <Save className="size-3.5" /> Save & Publish
          </Button>
        </div>
      </div>

      {/* Single-page editor — all sections visible at once */}
      <div className="space-y-10">

        {/* 1. Announcement Bar */}
        <section id="announcement" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">1</span>
            <h2 className="font-display-italic text-2xl text-secondary">Announcement Bar</h2>
            <div className="ml-auto flex items-center gap-2">
              <Label htmlFor="ann-toggle" className="text-xs font-semibold">Enabled</Label>
              <Switch id="ann-toggle" checked={announcementEnabled} onCheckedChange={setAnnouncementEnabled} />
            </div>
          </div>
          <div className="max-w-xl rounded-sm border bg-card p-5 shadow-sm space-y-4">
            <div>
              <Label htmlFor="ann-text" className="text-xs font-semibold">Announcement Text</Label>
              <Input id="ann-text" value={announcementText} onChange={(e) => setAnnouncementText(e.target.value)} placeholder="Free shipping across India on orders above ?999 | Wear the Vibe" className="mt-1" />
            </div>
            <div>
              <Label htmlFor="ann-link" className="text-xs font-semibold">Click Destination Link</Label>
              <UrlPicker id="ann-link" value={announcementLink} onChange={setAnnouncementLink} className="mt-1" />
            </div>
            <div className="pt-1">
              <p className="eyebrow text-xs mb-1.5">Preview:</p>
              {announcementEnabled ? (
                <div className="bg-secondary text-highlight p-2 text-center text-xs font-semibold uppercase tracking-wider rounded">{announcementText}</div>
              ) : (
                <p className="text-xs text-muted-foreground italic">(Announcement bar is currently disabled)</p>
              )}
            </div>
          </div>
        </section>

        {/* 2. Hero Slides */}
        <section id="hero" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">2</span>
            <h2 className="font-display-italic text-2xl text-secondary">Hero Slides</h2>
            <p className="text-xs text-muted-foreground hidden sm:block">Manage full-screen banner slides.</p>
            <Button size="sm" onClick={handleOpenAddSlide} className="ml-auto"><Plus className="size-3.5" /> Add Slide</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {slides.map((s, idx) => (
              <div key={s.id} className="rounded-sm border bg-card p-4 shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs uppercase text-secondary">Slide {idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveSlide(idx, "up")} disabled={idx === 0} className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30" title="Move up"><ArrowUp className="size-3.5" /></button>
                    <button type="button" onClick={() => moveSlide(idx, "down")} disabled={idx === slides.length - 1} className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30" title="Move down"><ArrowDown className="size-3.5" /></button>
                    <button type="button" onClick={() => setSlides(slides.filter((x) => x.id !== s.id))} className="p-1 text-muted-foreground hover:text-destructive" title="Delete slide"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
                <div className="aspect-[21/9] rounded overflow-hidden bg-surface border">
                  <img src={s.imageDesktop} alt={s.headline} className="size-full object-cover" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-foreground truncate">{s.headline.replace("\n", " ")}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">{s.subtext}</p>
                </div>
                <div className="flex items-center justify-between border-t pt-2">
                  <span className={`text-[11px] font-bold uppercase ${s.active ? "text-emerald-600" : "text-muted-foreground"}`}>{s.active ? "Active" : "Inactive"}</span>
                  <Button size="sm" variant="outline" onClick={() => { setEditingSlide(s); setIsSlideModalOpen(true); }} className="text-xs h-7">Edit Slide</Button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Category Tiles */}
        <section id="categories" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">3</span>
            <h2 className="font-display-italic text-2xl text-secondary">Category Tiles</h2>
            <p className="text-xs text-muted-foreground hidden sm:block">The 4 main category cards shown on the homepage.</p>
            <Button size="sm" onClick={handleOpenAddCat} className="ml-auto"><Plus className="size-3.5" /> Add Category Tile</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categoryTiles.map((c, idx) => (
              <div key={c.id} className="rounded-sm border bg-card p-4 shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs uppercase text-secondary">{c.name}</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveCat(idx, "up")} disabled={idx === 0} className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
                    <button type="button" onClick={() => moveCat(idx, "down")} disabled={idx === categoryTiles.length - 1} className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                    <button type="button" onClick={() => setCategoryTiles(categoryTiles.filter((x) => x.id !== c.id))} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
                <div className="aspect-[3/4] rounded overflow-hidden bg-surface border">
                  <img src={c.image} alt={c.name} className="size-full object-cover" />
                </div>
                <p className="text-xs text-muted-foreground truncate">{c.blurb}</p>
                <Button size="sm" variant="outline" onClick={() => { setEditingCat(c); setIsCatModalOpen(true); }} className="w-full text-xs h-7">Edit Category</Button>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Section Manager */}
        <section id="sections" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">4</span>
            <h2 className="font-display-italic text-2xl text-secondary">Section Manager</h2>
            <p className="text-xs text-muted-foreground hidden sm:block">Show / hide and reorder homepage sections.</p>
          </div>
          <div className="max-w-3xl rounded-sm border bg-card shadow-sm divide-y">
            {[...sections].sort((a, b) => a.order - b.order).map((sec, idx) => (
              <div key={sec.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5 hover:bg-surface/50">
                <div className="flex items-center gap-3">
                  <span className="grid size-6 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">{idx + 1}</span>
                  <div>
                    <Input value={sec.title} onChange={(e) => { const val = e.target.value; setSections(sections.map((s) => (s.id === sec.id ? { ...s, title: val } : s))); }} className="h-8 font-semibold text-xs w-48 sm:w-60" />
                    <p className="text-[11px] text-muted-foreground mt-0.5">{sec.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor={`sec-vis-${sec.id}`} className="text-xs text-muted-foreground">{sec.visible ? "Visible" : "Hidden"}</Label>
                    <Switch id={`sec-vis-${sec.id}`} checked={sec.visible} onCheckedChange={(checked) => setSections(sections.map((s) => (s.id === sec.id ? { ...s, visible: checked } : s)))} />
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveSection(idx, "up")} disabled={idx === 0} className="p-1 rounded hover:bg-accent disabled:opacity-30"><ArrowUp className="size-4" /></button>
                    <button type="button" onClick={() => moveSection(idx, "down")} disabled={idx === sections.length - 1} className="p-1 rounded hover:bg-accent disabled:opacity-30"><ArrowDown className="size-4" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Marquee ribbon texts */}
        <section id="marquee" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">4b</span>
            <h2 className="font-display-italic text-2xl text-secondary">Marquee Ribbon</h2>
            <p className="text-xs text-muted-foreground hidden sm:block">The scrolling words under the hero. The logo between them stays fixed.</p>
          </div>

          <div className="mb-4 overflow-hidden rounded-sm bg-primary py-3 text-highlight" aria-label="Live ribbon preview">
            <div className="flex w-max gap-10 whitespace-nowrap font-display-italic text-xl px-4">
              {marqueeTexts.map((t) => t.trim()).filter(Boolean).map((t, i) => (
                <span key={`${t}-${i}`} className="flex items-center gap-10">
                  {t} <LogoImage className="h-5 w-auto inline-block drop-shadow-sm select-none" />
                </span>
              ))}
              {marqueeTexts.every((t) => !t.trim()) && <span className="text-sm opacity-70">Add some text to show the ribbon.</span>}
            </div>
          </div>

          <div className="max-w-3xl space-y-2">
            {marqueeTexts.map((text, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-6 text-right font-mono text-xs text-muted-foreground">{i + 1}</span>
                <Input
                  value={text}
                  maxLength={60}
                  onChange={(e) => { const val = e.target.value; setMarqueeTexts(marqueeTexts.map((t, j) => (j === i ? val : t))); }}
                  placeholder="e.g. Free returns"
                  className="h-9 text-xs"
                  aria-label={`Ribbon text ${i + 1}`}
                />
                <button
                  type="button"
                  aria-label="Move up"
                  disabled={i === 0}
                  onClick={() => { const c = [...marqueeTexts]; [c[i - 1], c[i]] = [c[i]!, c[i - 1]!]; setMarqueeTexts(c); }}
                  className="p-1 rounded hover:bg-accent disabled:opacity-30"
                >
                  <ArrowUp className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  disabled={i === marqueeTexts.length - 1}
                  onClick={() => { const c = [...marqueeTexts]; [c[i + 1], c[i]] = [c[i]!, c[i + 1]!]; setMarqueeTexts(c); }}
                  className="p-1 rounded hover:bg-accent disabled:opacity-30"
                >
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Remove text"
                  onClick={() => setMarqueeTexts(marqueeTexts.filter((_, j) => j !== i))}
                  className="p-1 rounded text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" className="text-xs gap-1.5" onClick={() => setMarqueeTexts([...marqueeTexts, ""])}>
                <Plus className="size-3.5" /> Add text
              </Button>
              <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={() => setMarqueeTexts([...DEFAULT_MARQUEE_TEXTS])}>
                Restore original texts
              </Button>
            </div>
          </div>
        </section>

        {/* 5. Curation */}
        <section id="curation" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">5</span>
            <h2 className="font-display-italic text-2xl text-secondary">Curation</h2>
            <p className="text-xs text-muted-foreground hidden sm:block">Choose which products appear in New Arrivals and Best Sellers.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-sm border bg-card p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-secondary">New Arrivals</h3>
              <div className="flex gap-2">
                <Button type="button" variant={newArrivalsMode === "auto" ? "secondary" : "outline"} size="sm" onClick={() => setNewArrivalsMode("auto")} className="text-xs">Automatic</Button>
                <Button type="button" variant={newArrivalsMode === "manual" ? "secondary" : "outline"} size="sm" onClick={() => setNewArrivalsMode("manual")} className="text-xs">Manual Pick</Button>
              </div>
              {newArrivalsMode === "manual" && (
                <div className="max-h-48 overflow-y-auto divide-y border rounded p-2 text-xs">
                  {shop.products.map((p) => { const checked = newArrivalIds.includes(p.id); return (
                    <label key={p.id} className="flex items-center gap-2 p-1.5 cursor-pointer hover:bg-surface">
                      <input type="checkbox" checked={checked} onChange={(e) => { if (e.target.checked) setNewArrivalIds([...newArrivalIds, p.id]); else setNewArrivalIds(newArrivalIds.filter((id) => id !== p.id)); }} />
                      <span className="font-medium truncate">{p.name}</span>
                    </label>
                  ); })}
                </div>
              )}
            </div>
            <div className="rounded-sm border bg-card p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-secondary">Best Sellers</h3>
              <div className="flex gap-2">
                <Button type="button" variant={bestSellersMode === "auto" ? "secondary" : "outline"} size="sm" onClick={() => setBestSellersMode("auto")} className="text-xs">Automatic</Button>
                <Button type="button" variant={bestSellersMode === "manual" ? "secondary" : "outline"} size="sm" onClick={() => setBestSellersMode("manual")} className="text-xs">Manual Pick</Button>
              </div>
              {bestSellersMode === "manual" && (
                <div className="max-h-48 overflow-y-auto divide-y border rounded p-2 text-xs">
                  {shop.products.map((p) => { const checked = bestSellerIds.includes(p.id); return (
                    <label key={p.id} className="flex items-center gap-2 p-1.5 cursor-pointer hover:bg-surface">
                      <input type="checkbox" checked={checked} onChange={(e) => { if (e.target.checked) setBestSellerIds([...bestSellerIds, p.id]); else setBestSellerIds(bestSellerIds.filter((id) => id !== p.id)); }} />
                      <span className="font-medium truncate">{p.name}</span>
                    </label>
                  ); })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. Promo Banner */}
        <section id="promo" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">6</span>
            <h2 className="font-display-italic text-2xl text-secondary">Promotional Split Banner</h2>
            <div className="ml-auto flex items-center gap-2">
              <Label htmlFor="promo-active" className="text-xs font-semibold">Active</Label>
              <Switch id="promo-active" checked={promoBanner.active} onCheckedChange={(val) => setPromoBanner({ ...promoBanner, active: val })} />
            </div>
          </div>
          <div className="max-w-xl rounded-sm border bg-card p-5 shadow-sm space-y-4">
            <ImageUploader label="Promotional Banner Photo" value={promoBanner.image} onChange={(img) => setPromoBanner({ ...promoBanner, image: img })} placeholderLabel="Promo Banner 1024x1024" aspectRatio="square" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label htmlFor="promo-eyebrow" className="text-xs font-semibold">Eyebrow Tag</Label><Input id="promo-eyebrow" value={promoBanner.eyebrow} onChange={(e) => setPromoBanner({ ...promoBanner, eyebrow: e.target.value })} className="mt-1 h-9 text-xs" /></div>
              <div><Label htmlFor="promo-title" className="text-xs font-semibold">Headline</Label><Input id="promo-title" value={promoBanner.title} onChange={(e) => setPromoBanner({ ...promoBanner, title: e.target.value })} className="mt-1 h-9 text-xs" /></div>
              <div className="sm:col-span-2"><Label htmlFor="promo-subtext" className="text-xs font-semibold">Subtext</Label><Textarea id="promo-subtext" value={promoBanner.subtext} onChange={(e) => setPromoBanner({ ...promoBanner, subtext: e.target.value })} className="mt-1 text-xs" /></div>
              <div><Label htmlFor="promo-btn" className="text-xs font-semibold">Button Label</Label><Input id="promo-btn" value={promoBanner.buttonText} onChange={(e) => setPromoBanner({ ...promoBanner, buttonText: e.target.value })} className="mt-1 h-9 text-xs" /></div>
              <div className="sm:col-span-2">
                <Label htmlFor="promo-link" className="text-xs font-semibold">Button Destination Link</Label>
                <UrlPicker id="promo-link" value={promoBanner.buttonLink} onChange={(val) => setPromoBanner({ ...promoBanner, buttonLink: val })} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="promo-bg" className="text-xs font-semibold">Background Color</Label>
                <div className="flex gap-2 mt-1">
                  <Input id="promo-bg" type="color" value={promoBanner.bgColor || "#B3232F"} onChange={(e) => setPromoBanner({ ...promoBanner, bgColor: e.target.value })} className="size-9 p-1 shrink-0" />
                  <Input value={promoBanner.bgColor || "#B3232F"} onChange={(e) => setPromoBanner({ ...promoBanner, bgColor: e.target.value })} className="h-9 text-xs uppercase" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Trust Strip */}
        <section id="trust" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">7</span>
            <h2 className="font-display-italic text-2xl text-secondary">Trust Strip</h2>
            <p className="text-xs text-muted-foreground hidden sm:block">The 4 guarantee icons below best-sellers.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {trustItems.map((item, i) => (
              <div key={item.id} className="p-3 border rounded bg-card shadow-sm space-y-2">
                <span className="font-bold text-xs uppercase text-secondary">Guarantee {i + 1}</span>
                <Input value={item.title} onChange={(e) => { const val = e.target.value; setTrustItems(trustItems.map((t) => (t.id === item.id ? { ...t, title: val } : t))); }} placeholder="Title" className="h-8 text-xs font-semibold" />
                <Input value={item.text} onChange={(e) => { const val = e.target.value; setTrustItems(trustItems.map((t) => (t.id === item.id ? { ...t, text: val } : t))); }} placeholder="Subtitle" className="h-8 text-xs" />
              </div>
            ))}
          </div>
        </section>

        {/* 8. Instagram Gallery */}
        <section id="instagram" className="scroll-mt-20">
          <div className="flex items-center gap-3 mb-4 border-b pb-3">
            <span className="grid size-7 place-items-center rounded bg-secondary text-highlight font-mono text-xs font-bold">8</span>
            <h2 className="font-display-italic text-2xl text-secondary">Instagram Gallery</h2>
            <div className="ml-auto flex items-center gap-2">
              <Label htmlFor="insta-handle" className="text-xs font-semibold">Handle:</Label>
              <Input id="insta-handle" value={instaHandle} onChange={(e) => setInstaHandle(e.target.value)} className="h-8 text-xs w-44" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {gallery.map((g, idx) => (
              <div key={g.id || idx} className="border rounded p-2 bg-card shadow-sm space-y-2">
                <ImageUploader value={g.image} onChange={(img) => { setGallery(gallery.map((x, i) => (i === idx ? { ...x, image: img } : x))); }} placeholderLabel={`IG Photo ${idx + 1}`} aspectRatio="square" />
                <Input value={g.link || ""} onChange={(e) => { const l = e.target.value; setGallery(gallery.map((x, i) => (i === idx ? { ...x, link: l } : x))); }} placeholder="https://..." className="h-7 text-[10px]" />
              </div>
            ))}
          </div>
        </section>

        {/* Sticky bottom Save bar */}
        <div className="sticky bottom-4 flex justify-end gap-2 pt-6 border-t bg-background/90 backdrop-blur py-3 px-1 rounded-sm">
          <Button type="button" variant="outline" size="sm" onClick={handleResetToDefault} className="text-xs gap-1.5 border-destructive text-destructive hover:bg-destructive/10">
            <RefreshCw className="size-3.5" /> Reset to Default
          </Button>
          <Button type="button" onClick={handleSaveAndPublish} className="bg-primary hover:bg-primary-hover text-primary-foreground font-bold text-xs uppercase tracking-wider gap-1.5 shadow-sm">
            <Save className="size-3.5" /> Save &amp; Publish
          </Button>
        </div>

      </div>

      {/* Hero Slide Dialog */}
      {editingSlide && (
        <Dialog open={isSlideModalOpen} onOpenChange={setIsSlideModalOpen}>
          <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto pr-3">
            <DialogHeader>
              <DialogTitle className="font-display-italic text-2xl text-secondary">
                Edit Hero Slide
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSaveSlide} className="space-y-4 pt-2">
              <ImageUploader
                label="Desktop Banner Image (1920x800)"
                value={editingSlide.imageDesktop}
                onChange={(img) => setEditingSlide({ ...editingSlide, imageDesktop: img })}
                placeholderLabel="Hero Desktop 1920x800"
                aspectRatio="hero"
              />

              <ImageUploader
                label="Mobile Banner Image (Optional)"
                value={editingSlide.imageMobile || ""}
                onChange={(img) => setEditingSlide({ ...editingSlide, imageMobile: img })}
                placeholderLabel="Hero Mobile 800x1000"
                aspectRatio="portrait"
              />

              <div>
                <Label htmlFor="slide-head" className="text-xs font-semibold">Headline</Label>
                <Textarea
                  id="slide-head"
                  required
                  rows={2}
                  value={editingSlide.headline}
                  onChange={(e) => setEditingSlide({ ...editingSlide, headline: e.target.value })}
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="slide-sub" className="text-xs font-semibold">Subtext</Label>
                <Textarea
                  id="slide-sub"
                  rows={2}
                  value={editingSlide.subtext}
                  onChange={(e) => setEditingSlide({ ...editingSlide, subtext: e.target.value })}
                  className="mt-1 text-xs"
                />
              </div>

              <div className="space-y-3 rounded-sm border bg-surface/40 p-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="slide-btn1" className="text-xs font-semibold">Primary Button Label</Label>
                    <Input
                      id="slide-btn1"
                      value={editingSlide.primaryBtnText}
                      onChange={(e) => setEditingSlide({ ...editingSlide, primaryBtnText: e.target.value })}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="slide-link1" className="text-xs font-semibold">Primary Destination Link</Label>
                    <UrlPicker
                      id="slide-link1"
                      value={editingSlide.primaryBtnLink}
                      onChange={(val) => setEditingSlide({ ...editingSlide, primaryBtnLink: val })}
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t">
                  <div>
                    <Label htmlFor="slide-btn2" className="text-xs font-semibold">Secondary Button Label</Label>
                    <Input
                      id="slide-btn2"
                      value={editingSlide.secondaryBtnText}
                      onChange={(e) => setEditingSlide({ ...editingSlide, secondaryBtnText: e.target.value })}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="slide-link2" className="text-xs font-semibold">Secondary Destination Link</Label>
                    <UrlPicker
                      id="slide-link2"
                      value={editingSlide.secondaryBtnLink}
                      onChange={(val) => setEditingSlide({ ...editingSlide, secondaryBtnLink: val })}
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Switch
                  id="slide-act"
                  checked={editingSlide.active}
                  onCheckedChange={(val) => setEditingSlide({ ...editingSlide, active: val })}
                />
                <Label htmlFor="slide-act" className="text-xs font-semibold">Active Slide</Label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" onClick={() => setIsSlideModalOpen(false)}>Cancel</Button>
                <Button type="submit">Save Slide</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Category Tile Dialog */}
      {editingCat && (
        <Dialog open={isCatModalOpen} onOpenChange={setIsCatModalOpen}>
          <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto pr-3">
            <DialogHeader>
              <DialogTitle className="font-display-italic text-2xl text-secondary">
                Edit Category Tile
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSaveCat} className="space-y-4 pt-2">
              <ImageUploader
                label="Category Photo"
                value={editingCat.image}
                onChange={(img) => setEditingCat({ ...editingCat, image: img })}
                placeholderLabel={`${editingCat.name} 896x1152`}
                aspectRatio="portrait"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="cat-name" className="text-xs font-semibold">Name</Label>
                  <Input
                    id="cat-name"
                    required
                    value={editingCat.name}
                    onChange={(e) => {
                      const newName = e.target.value;
                      const autoSlug = newName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                      setEditingCat({
                        ...editingCat,
                        name: newName,
                        slug: editingCat.slug === "new-category" || !editingCat.slug ? autoSlug : editingCat.slug,
                      });
                    }}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label htmlFor="cat-slug" className="text-xs font-semibold">Slug (URL)</Label>
                  <Input
                    id="cat-slug"
                    list="cat-slug-suggestions"
                    required
                    value={editingCat.slug}
                    onChange={(e) => setEditingCat({ ...editingCat, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
                    className="mt-1 h-9 text-xs font-mono"
                    placeholder="e.g. belts, caps"
                  />
                  <datalist id="cat-slug-suggestions">
                    <option value="belts">Belts Collection</option>
                    <option value="caps">Caps & Headwear</option>
                    <option value="wallets">Wallets & Holders</option>
                    <option value="chains">Chains & Jewelry</option>
                    <option value="sunglasses">Sunglasses & Eyewear</option>
                    <option value="bracelets">Bracelets & Rings</option>
                  </datalist>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground -mt-2">
                Links to: <code className="text-secondary font-semibold">/shop/{editingCat.slug || "..."}</code>
              </p>

              <div>
                <Label htmlFor="cat-blurb" className="text-xs font-semibold">Blurb</Label>
                <Input
                  id="cat-blurb"
                  value={editingCat.blurb}
                  onChange={(e) => setEditingCat({ ...editingCat, blurb: e.target.value })}
                  placeholder="e.g. Leather, braided & canvas"
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <Switch
                    id="cat-menu"
                    checked={editingCat.visibleInMenu}
                    onCheckedChange={(val) => setEditingCat({ ...editingCat, visibleInMenu: val })}
                  />
                  <Label htmlFor="cat-menu" className="text-xs font-semibold">Visible in Menu</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="cat-act"
                    checked={editingCat.active}
                    onCheckedChange={(val) => setEditingCat({ ...editingCat, active: val })}
                  />
                  <Label htmlFor="cat-act" className="text-xs font-semibold">Active Tile</Label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" onClick={() => setIsCatModalOpen(false)}>Cancel</Button>
                <Button type="submit">Save Category</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Live Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] p-0 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-3 p-3 border-b bg-secondary text-secondary-foreground">
            <span className="font-display-italic text-lg text-highlight">Storefront Live Preview</span>
            <span className="hidden text-xs text-white/70 sm:block">Shows your edits as you type. Nothing is published until you click Save &amp; Publish.</span>
            <div className="flex gap-1 pr-6">
              {(["desktop", "mobile"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPreviewDevice(d)}
                  aria-pressed={previewDevice === d}
                  className={`rounded px-2.5 py-1 text-xs font-semibold capitalize ${previewDevice === d ? "bg-highlight text-secondary" : "text-white/80 hover:bg-white/10"}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 bg-muted">
            <iframe
              ref={previewFrame}
              src={PREVIEW_URL}
              title="Storefront Preview"
              className={`mx-auto block h-[70vh] border rounded bg-background shadow-inner ${previewDevice === "mobile" ? "w-[390px] max-w-full" : "w-full"}`}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
