import { Link } from "@tanstack/react-router";
import { ChevronRight, Heart, Menu, MessageCircle, Package, ShieldAlert, UserRound } from "lucide-react";
import { useState } from "react";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useShop } from "@/store/shop";
import { safeImageUrl } from "@/lib/placeholder";
import logo from "@/assets/ryft-logo.png.asset.json";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const user = useShop((s) => s.user);
  const categoryTiles = useShop((s) => s.categoryTiles);
  const settings = useShop((s) => s.storeSettings);

  const categories = categoryTiles.filter((c) => c.visibleInMenu && c.active);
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
        <div className="border-b px-5 py-4 flex items-center justify-between">
          <Link to="/" onClick={close}>
            <img src={logo.url} alt="Ryft" className="h-10 w-auto" />
          </Link>
          {user?.role === "admin" && (
            <Link
              to="/admin"
              onClick={close}
              className="flex items-center gap-1 rounded bg-secondary px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-highlight"
            >
              <ShieldAlert className="size-3" /> Admin
            </Link>
          )}
        </div>
        <nav className="flex flex-col px-5 py-3" aria-label="Shop categories">
          <Link
            to="/shop/$category"
            params={{ category: "new-arrivals" }}
            onClick={close}
            className="flex items-center gap-3 border-b py-3 text-sm font-semibold uppercase tracking-[0.12em]"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-surface font-display-italic text-lg text-primary">
              ★
            </span>
            <span className="flex-1">New Arrivals</span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>

          {categories.map((c) => (
            <Link
              key={c.slug}
              to="/shop/$category"
              params={{ category: c.slug }}
              onClick={close}
              className="flex items-center gap-3 border-b py-3"
            >
              <img
                src={safeImageUrl(c.image, c.name, 100, 100)}
                alt=""
                className="size-11 shrink-0 rounded-sm object-cover bg-surface"
              />
              <span className="flex-1 text-sm font-semibold uppercase tracking-[0.12em]">
                {c.name}
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          ))}

          <Link
            to="/shop/$category"
            params={{ category: "sale" }}
            onClick={close}
            className="flex items-center gap-3 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-primary"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-primary/10 font-display-italic text-lg text-primary">
              %
            </span>
            <span className="flex-1">Sale</span>
            <ChevronRight className="size-4 text-primary" />
          </Link>
        </nav>
        <div className="mt-auto flex flex-col gap-1 bg-surface px-5 py-5 text-sm">
          <Link to="/favorites" onClick={close} className="flex items-center gap-3 py-2">
            <Heart className="size-4 text-primary" /> Favorites
          </Link>
          <Link to={user ? "/profile" : "/login"} onClick={close} className="flex items-center gap-3 py-2">
            <UserRound className="size-4" /> {user ? `My account (${user.name})` : "Login / Sign up"}
          </Link>
          <Link to="/profile" onClick={close} className="flex items-center gap-3 py-2">
            <Package className="size-4" /> My Orders & Tracking
          </Link>
          <a href={settings.whatsapp} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-2">
            <MessageCircle className="size-4 text-emerald-600" /> WhatsApp us
          </a>
          <Link to="/admin" onClick={close} className="flex items-center gap-3 py-2 text-xs text-muted-foreground hover:text-foreground">
            <ShieldAlert className="size-3.5" /> Store Admin Panel
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
