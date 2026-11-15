import { useState, type MouseEvent } from "react";
import { ZoomIn } from "lucide-react";
import { cn } from "@/lib/utils";
import { safeImageUrl } from "@/lib/placeholder";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");

  const galleryImages = images && images.length > 0 ? images : [safeImageUrl(null, name)];

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <div className="scrollbar-none flex gap-2 overflow-x-auto md:w-20 md:flex-col" role="tablist" aria-label="Product images">
        {galleryImages.map((src, i) => (
          <button
            key={src + i}
            type="button"
            role="tab"
            aria-selected={i === active}
            aria-label={`Image ${i + 1}`}
            onClick={() => setActive(i)}
            className={cn(
              "aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-sm bg-surface ring-offset-2 transition md:w-full",
              i === active ? "ring-2 ring-secondary" : "opacity-70 hover:opacity-100",
            )}
          >
            <img src={safeImageUrl(src, `${name} ${i + 1}`, 200, 260)} alt="" className="size-full object-cover" loading="lazy" />
          </button>
        ))}
      </div>
      <div
        className={cn("relative aspect-[3/4] flex-1 overflow-hidden rounded-sm bg-surface", zoom ? "cursor-zoom-out" : "cursor-zoom-in")}
        onMouseMove={onMove}
        onMouseLeave={() => setZoom(false)}
        onClick={() => setZoom((z) => !z)}
      >
        <img
          key={active}
          src={safeImageUrl(galleryImages[active] || galleryImages[0], name, 896, 1152)}
          alt={name}
          width={896}
          height={1152}
          className="animate-in fade-in size-full object-cover transition-transform duration-300"
          style={{ transform: zoom ? "scale(2)" : "scale(1)", transformOrigin: origin }}
        />
        <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider">
          <ZoomIn className="size-3.5" /> {zoom ? "Tap to exit" : "Tap to zoom"}
        </span>
      </div>
    </div>
  );
}
