import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, Search, ShieldAlert, ShoppingBag, UserRound } from "lucide-react";
import { useEffect } from "react";

import { useShop, cartCount } from "@/store/shop";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { SearchPanel } from "./SearchPanel";

function CountBadge({
  n,
  tone = "primary",
  className,
}: {
  n: number;
  tone?: "primary" | "highlight";
  className?: string;
}) {
  if (n <= 0) return null;
  return (
    <span
      className={cn(
        "absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold leading-[18px]",
        tone === "primary" ? "bg-primary text-primary-foreground" : "bg-highlight text-highlight-foreground",
        className,
      )}
    >
      {n > 9 ? "9+" : n}
    </span>
  );
}

export { CountBadge };

const iconBtn = "relative grid size-10 place-items-center rounded-sm transition-colors hover:bg-accent";

export function Header() {
  const count = useShop((s) => cartCount(s.cart));
  const favCount = useShop((s) => s.favorites.length);
  const user = useShop((s) => s.user);
  const categoryTiles = useShop((s) => s.categoryTiles);
  const categories = categoryTiles.filter((c) => c.visibleInMenu && c.active);
  const setCartOpen = useShop((s) => s.setCartOpen);
  const searchOpen = useShop((s) => s.searchOpen);
  const setSearchOpen = useShop((s) => s.setSearchOpen);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setSearchOpen(false), [pathname, setSearchOpen]);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="container-page grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 md:h-[72px] lg:grid-cols-[auto_1fr_auto]">
        <div className="flex min-w-0 items-center gap-2">
          <MobileMenu />
          <Logo />
        </div>

        <nav className="hidden items-center justify-center gap-6 px-4 lg:flex" aria-label="Main">
          <Link
            to="/shop/$category"
            params={{ category: "new-arrivals" }}
            className="link-underline py-1 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors hover:text-primary"
            activeProps={{ className: "text-primary font-bold" }}
          >
            New Arrivals
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to="/shop/$category"
              params={{ category: cat.slug }}
              className="link-underline py-1 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors hover:text-primary"
              activeProps={{ className: "text-primary font-bold" }}
            >
              {cat.name}
            </Link>
          ))}
          <Link
            to="/shop/$category"
            params={{ category: "sale" }}
            className="link-underline py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-primary transition-colors hover:opacity-85"
            activeProps={{ className: "underline" }}
          >
            Sale
          </Link>
        </nav>

        <div className="flex items-center justify-end gap-1">
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="mr-1 hidden items-center gap-1.5 rounded-sm bg-secondary px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-highlight transition-colors hover:bg-secondary/90 md:flex"
            >
              <ShieldAlert className="size-3.5" /> Admin
            </Link>
          )}

          <button
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen(!searchOpen)}
            className={iconBtn}
          >
            <Search className="size-5" />
          </button>

          <Link to="/favorites" aria-label={`Favorites (${favCount})`} className={cn(iconBtn, "max-md:hidden")}>
            <Heart className="size-5" />
            <CountBadge n={favCount} tone="highlight" />
          </Link>

          <Link
            to={user ? "/profile" : "/login"}
            aria-label={user ? `Account (${user.name})` : "Login"}
            className={cn(iconBtn, "max-md:hidden")}
          >
            <UserRound className="size-5" />
            {user && <span className="absolute bottom-1 right-1 size-2 rounded-full bg-emerald-500 ring-2 ring-background" />}
          </Link>

          <button
            type="button"
            aria-label={`Cart (${count} items)`}
            onClick={() => setCartOpen(true)}
            className={iconBtn}
          >
            <ShoppingBag className="size-5" />
            <CountBadge n={count} />
          </button>
        </div>
      </div>
      {searchOpen && <SearchPanel />}
    </header>
  );
}
