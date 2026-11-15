import { Link } from "@tanstack/react-router";
import { ChevronRight, Heart, Menu, MessageCircle, Package, UserRound } from "lucide-react";
import { useState } from "react";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CATEGORIES } from "@/data/products";
import { useShop } from "@/store/shop";
import { NAV_LINKS, STORE } from "./nav";
import logo from "@/assets/ryft-logo.png.asset.json";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const user = useShop((s) => s.user);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Open menu" className="-ml-2 grid size-10 place-items-center rounded-sm hover:bg-accent lg:hidden">
          <Menu className="size-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[86%] max-w-sm flex-col gap-0 overflow-y-auto p-0">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="border-b px-5 py-4">
          <img src={logo.url} alt="Ryft" className="h-10 w-auto" />
        </div>
        <nav className="flex flex-col px-5 py-3" aria-label="Shop categories">
          {NAV_LINKS.map((l) => {
            const cat = CATEGORIES.find((c) => c.slug === l.collection);
            return (
              <Link
                key={l.collection}
                to="/shop/$category"
                params={{ category: l.collection }}
                onClick={close}
                className="flex items-center gap-3 border-b py-3 last:border-0"
              >
                {cat ? (
                  <img src={cat.image} alt="" className="size-11 shrink-0 rounded-sm object-cover" />
                ) : (
                  <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-surface font-display-italic text-lg text-primary">
                    {l.collection === "sale" ? "%" : "N"}
                  </span>
                )}
                <span className={`flex-1 text-sm font-semibold uppercase tracking-[0.12em] ${l.collection === "sale" ? "text-primary" : ""}`}>
                  {l.label}
                </span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-1 bg-surface px-5 py-5 text-sm">
          <Link to="/favorites" onClick={close} className="flex items-center gap-3 py-2">
            <Heart className="size-4" /> Favorites
          </Link>
          <Link to={user ? "/profile" : "/login"} onClick={close} className="flex items-center gap-3 py-2">
            <UserRound className="size-4" /> {user ? "My account" : "Login / Sign up"}
          </Link>
          <Link to="/profile" search={{ tab: "orders" }} onClick={close} className="flex items-center gap-3 py-2">
            <Package className="size-4" /> Track order
          </Link>
          <a href={STORE.whatsapp} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-2">
            <MessageCircle className="size-4" /> WhatsApp us
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
