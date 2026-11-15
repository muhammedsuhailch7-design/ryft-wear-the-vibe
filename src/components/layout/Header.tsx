import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, Search, ShoppingBag, UserRound } from "lucide-react";
import { useEffect } from "react";

import { useShop, cartCount } from "@/store/shop";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NAV_LINKS } from "./nav";
import { SearchPanel } from "./SearchPanel";

function CountBadge({ n, tone = "primary" }: { n: number; tone?: "primary" | "highlight" }) {
  if (n <= 0) return null;
  return (
    <span
      className={cn(
        "absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold leading-[18px]",
        tone === "primary" ? "bg-primary text-primary-foreground" : "bg-highlight text-highlight-foreground",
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
  const setCartOpen = useShop((s) => s.setCartOpen);
  const searchOpen = useShop((s) => s.searchOpen);
  const setSearchOpen = useShop((s) => s.setSearchOpen);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setSearchOpen(false), [pathname, setSearchOpen]);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="container-page grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 md:h-[72px] lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-1">
          <MobileMenu />
          <Logo />
        </div>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.collection}
              to="/shop/$category"
              params={{ category: l.collection }}
              className={cn(
                "link-underline py-1 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors hover:text-primary",
                l.collection === "sale" && "text-primary",
              )}
              activeProps={{ className: "text-primary" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-0.5">
          <button type="button" aria-label="Search" aria-expanded={searchOpen} onClick={() => setSearchOpen(!searchOpen)} className={iconBtn}>
            <Search className="size-5" />
          </button>
          <Link to="/favorites" aria-label={`Favorites (${favCount})`} className={cn(iconBtn, "max-md:hidden")}>
            <Heart className="size-5" />
            <CountBadge n={favCount} tone="highlight" />
          </Link>
          <Link to={user ? "/profile" : "/login"} aria-label={user ? "My account" : "Login"} className={cn(iconBtn, "max-md:hidden")}>
            <UserRound className="size-5" />
          </Link>
          <button type="button" aria-label={`Cart (${count} items)`} onClick={() => setCartOpen(true)} className={iconBtn}>
            <ShoppingBag className="size-5" />
            <CountBadge n={count} />
          </button>
        </div>
      </div>
      {searchOpen && <SearchPanel />}
    </header>
  );
}
