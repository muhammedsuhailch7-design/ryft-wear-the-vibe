import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Star,
  ExternalLink,
  FolderTree,
  Home,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAdminAccess } from "@/lib/admin-access.functions";
import { loadAllOrders } from "@/lib/admin-orders";
import { loadAllCoupons } from "@/lib/admin-sync";
import { loadCatalog } from "@/lib/catalog-sync";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useShop, type User } from "@/store/shop";
import { LogoImage } from "@/components/layout/Logo";

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: "exclude-subtree" },
  head: () => ({
    meta: [
      { title: "Ryft Admin Dashboard — Store Management" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "description", content: "Manage ryft admin dashboard for the RYFT fashion accessories store." },
      { property: "og:title", content: "Ryft Admin Dashboard \u2014 Store Management" },
      { property: "og:description", content: "Manage ryft admin dashboard for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminLayout,
});

const NAV_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/homepage", label: "Homepage Manager", icon: Layers },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/sales", label: "Sales Report", icon: BarChart3 },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/coupons", label: "Coupons", icon: Tag },
  { to: "/admin/settings", label: "Store Settings", icon: Settings },
];

function AdminLayout() {
  const user = useShop((s) => s.user);
  const accountReady = useShop((s) => s.accountReady);
  const verifyAdmin = useServerFn(getAdminAccess);
  const access = useQuery({
    queryKey: ['admin-access', user?.id],
    queryFn: () => verifyAdmin(),
    enabled: accountReady && !!user,
    retry: false,
    staleTime: 0,
  });

  const logout = useShop((s) => s.logout);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // If user is not admin, show access gate
  const isAdmin = !!user && accountReady && access.data === true && !access.isError;

  // Owners see every real order, not just their own.
  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    loadAllOrders()
      .then((orders) => { if (active) useShop.setState({ orders }); })
      .catch(() => undefined);
    void loadAllCoupons().catch(() => undefined);
    void loadCatalog().catch(() => undefined);
    return () => { active = false; };
  }, [isAdmin]);

  if (!accountReady || (user && access.isPending)) {
    return <div className="container-page py-16" role="status">Checking store owner access…</div>;
  }


  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card rounded-sm p-6 sm:p-8 text-center shadow-2xl border">
          <div className="mx-auto grid size-16 place-items-center rounded-full bg-secondary text-highlight mb-4">
            <ShieldAlert className="size-8 text-highlight" />
          </div>
          <h1 className="font-display-italic text-3xl text-secondary">
            Store Admin Access
          </h1>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            {access.isError ? 'Could not verify your access. Refresh to try again.' : user ? 'Your account does not have store owner access. Only an approved owner can open this area.' : 'Sign in with your approved store owner account. Customer accounts cannot access this area.'}
          </p>

          <div className="mt-6 space-y-3">
            <Button
              asChild
              size="lg"
              className="w-full bg-primary hover:bg-primary-hover font-bold text-xs uppercase tracking-wider"
            >
              <Link to="/admin/login">Sign in</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/">← Return to Storefront</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="space-y-1 px-3 py-4 flex-1">
      {NAV_ITEMS.map((item) => {
        const isActive = item.exact ? pathname === item.to : pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to as any}
            onClick={onItemClick}
            className={`flex items-center gap-3 rounded-sm px-3 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-secondary-foreground/75 hover:bg-white/10 hover:text-highlight"
            }`}
          >
            <item.icon className="size-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-surface flex flex-col md:flex-row">
      {/* Desktop Left Sidebar in Navy */}
      <aside className="hidden md:flex w-64 flex-col bg-secondary text-secondary-foreground shrink-0 border-r border-secondary/20">
        {/* Brand header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-white/10">
          <Link to="/admin" className="flex items-center gap-2">
            <LogoImage className="h-8 w-auto" />
            <span className="font-display-italic text-lg tracking-wider text-highlight">
              ADMIN
            </span>
          </Link>
        </div>

        {/* Navigation list */}
        {renderNavLinks()}

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/10 space-y-3 text-xs">
          <div className="flex items-center justify-between text-secondary-foreground/80">
            <div className="truncate">
              <p className="font-bold text-highlight">{user.name}</p>
              <p className="text-[11px] text-white/60 truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate({ to: "/" });
              }}
              className="text-white/60 hover:text-highlight p-1"
              title="Log out"
            >
              <LogOut className="size-4" />
            </button>
          </div>

          <Button asChild variant="outline" size="sm" className="w-full text-xs border-white/20 text-white hover:bg-white/10">
            <Link to="/" target="_blank">
              <ExternalLink className="size-3.5" /> View Storefront
            </Link>
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden flex h-14 items-center justify-between px-4 bg-secondary text-secondary-foreground border-b border-white/10 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="p-1.5 text-white hover:text-highlight"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <LogoImage className="h-7 w-auto" />
          <span className="font-display-italic text-sm text-highlight">ADMIN</span>
        </div>

        <Link to="/" target="_blank" className="text-xs text-white/80 hover:text-highlight flex items-center gap-1">
          Store <ExternalLink className="size-3" />
        </Link>
      </div>

      {/* Mobile Drawer */}
      <Sheet open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
        <SheetContent side="left" className="w-64 bg-secondary text-secondary-foreground p-0 flex flex-col">
          <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
          <div className="h-14 flex items-center px-4 border-b border-white/10">
            <LogoImage className="h-7 w-auto" />
            <span className="ml-2 font-display-italic text-sm text-highlight">ADMIN PANEL</span>
          </div>
          {renderNavLinks(() => setMobileDrawerOpen(false))}
          <div className="p-4 border-t border-white/10 text-xs text-white/70">
            <p className="font-bold text-highlight">{user.name}</p>
            <p className="text-[11px] text-white/60">{user.email}</p>
          </div>
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="border-b bg-muted px-4 py-3 text-sm" role="note">These management screens are local previews. Changes here do not update live inventory, customer records, or order status. The sample credentials in Store Settings do not control your sign-in.</div>
        <Outlet />
      </main>
    </div>
  );
}
