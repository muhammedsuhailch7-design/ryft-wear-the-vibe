import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

import type { Product } from "@/data/products";
import { ProductCard } from "./ProductCard";

export function ProductRow({ products, label }: { products: Product[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-label={label}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 md:-mx-8 md:gap-5 md:scroll-px-8 md:px-8 xl:-mx-12 xl:scroll-px-12 xl:px-12"
      >
        {products.map((p) => (
          <ProductCard key={p.id} product={p} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%] xl:w-[19%]" />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-[38%] hidden justify-between md:flex">
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Scroll left"
          className="pointer-events-auto -ml-5 grid size-10 place-items-center rounded-full border bg-background shadow-lift transition hover:bg-secondary hover:text-secondary-foreground"
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Scroll right"
          className="pointer-events-auto -mr-5 grid size-10 place-items-center rounded-full border bg-background shadow-lift transition hover:bg-secondary hover:text-secondary-foreground"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
    </div>
  );
}
