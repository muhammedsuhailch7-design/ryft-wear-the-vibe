import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, Home, LayoutGrid, ShoppingBag, UserRound } from "lucide-react";

import { useShop, cartCount } from "@/store/shop";
import { cn } from "@/lib/utils";
import { CountBadge } from "./Header";

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const count = useShop((s) => cartCount(s.cart));
  const favCount = useShop((s) => s.favorites.length);
  const user = useShop((s) => s.user);

  const items = [
    { to: "/", label: "Home", icon: Home, active: pathname === "/" },
    { to: "/shop", label: "Shop", icon: LayoutGrid, active: pathname.startsWith("/shop") || pathname.startsWith("/product") },
    { to: "/favorites", label: "Favorites", icon: Heart, active: pathname === "/favorites", badge: favCount, tone: "highlight" as const },
    { to: "/cart", label: "Cart", icon: ShoppingBag, active: pathname === "/cart", badge: count },
    { to: user ? "/profile" : "/login", label: "Profile", icon: UserRound, active: ["/profile", "/login", "/signup"].includes(pathname) },
  ] as const;

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((it) => (
          <li key={it.label}>
            <Link
              to={it.to}
              className={cn(
                "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold uppercase tracking-wider transition-colors",
                it.active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {it.active && <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-primary" />}
              <span className="relative">
                <it.icon className={cn("size-5", it.active && it.label === "Favorites" && "fill-primary")} />
                {"badge" in it && (
                  <CountBadge
                    n={it.badge}
                    tone={"tone" in it ? it.tone : "primary"}
                    className="-right-2.5 -top-1.5 ring-2 ring-background"
                  />
                )}
              </span>
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
