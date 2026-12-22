import { Link, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { formatINR } from "@/lib/pricing";
import { useShop } from "@/store/shop";

export function SearchPanel() {
  const setSearchOpen = useShop((s) => s.setSearchOpen);
  const products = useShop((s) => s.products);
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSearchOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return products.filter((p) => p.isPublished).filter((p) =>
      [p.name, p.category, p.material, ...p.colors.map((c) => c.name)].join(" ").toLowerCase().includes(term),
    ).slice(0, 6);
  }, [q, products]);

  return (
    <div className="animate-in slide-in-from-top-2 fade-in border-t bg-background duration-200">
      <div className="container-page py-4">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setSearchOpen(false);
            navigate({ to: "/shop", search: { q: q.trim() || undefined } });
          }}
          className="flex items-center gap-3 border-b-2 border-secondary pb-2"
        >
          <Search className="size-5 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search belts, caps, wallets, chains…"
            aria-label="Search products"
            className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" className="grid size-9 place-items-center rounded-sm hover:bg-accent">
            <X className="size-5" />
          </button>
        </form>
        {q && (
          <div className="mt-4">
            {results.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">No products match “{q}”.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {results.map((p) => (
                  <li key={p.id}>
                    <Link to="/product/$slug" params={{ slug: p.slug }} onClick={() => setSearchOpen(false)} className="group block">
                      <div className="aspect-square overflow-hidden rounded-sm bg-surface">
                        <img src={p.images[0]} alt="" className="size-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
                      </div>
                      <p className="mt-2 line-clamp-1 text-xs font-medium">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{formatINR(p.price)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
