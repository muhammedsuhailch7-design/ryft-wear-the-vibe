import { Link } from "@tanstack/react-router";
import { ShoppingBag, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { QtyStepper } from "@/components/product/QtyStepper";
import { formatINR } from "@/lib/pricing";
import { cartCount, cartLines, useShop } from "@/store/shop";
import { FreeShippingMeter } from "./FreeShippingMeter";

export function CartDrawer() {
  const open = useShop((s) => s.cartOpen);
  const setOpen = useShop((s) => s.setCartOpen);
  const cart = useShop((s) => s.cart);
  const updateQty = useShop((s) => s.updateQty);
  const remove = useShop((s) => s.removeFromCart);
  const products = useShop(s => s.products);
  const lines = cartLines(cart, products);
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 shadow-drawer sm:max-w-md">
        <div className="border-b px-5 py-4">
          <SheetTitle className="font-display-italic text-2xl text-secondary">
            Your cart <span className="text-primary">({cartCount(cart)})</span>
          </SheetTitle>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <div className="grid size-20 place-items-center rounded-full bg-surface">
              <ShoppingBag className="size-8 text-secondary" />
            </div>
            <p className="font-display-italic text-2xl text-secondary">Your cart is empty</p>
            <p className="text-sm text-muted-foreground">Find something that matches your vibe.</p>
            <Button asChild onClick={close}>
              <Link to="/shop">Start shopping</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="px-5 pt-4">
              <FreeShippingMeter subtotal={subtotal} />
            </div>
            <ul className="flex-1 divide-y overflow-y-auto px-5">
              {lines.map((l) => (
                <li key={l.key} className="flex gap-3 py-4">
                  <Link to="/product/$slug" params={{ slug: l.product.slug }} onClick={close} className="shrink-0">
                    <img src={l.product.images[0]} alt={l.product.name} className="h-28 w-[84px] rounded-sm bg-surface object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link to="/product/$slug" params={{ slug: l.product.slug }} onClick={close} className="line-clamp-2 text-sm font-medium hover:text-primary">
                        {l.product.name}
                      </Link>
                      <button type="button" onClick={() => remove(l.key)} aria-label={`Remove ${l.product.name}`} className="-mr-1 grid size-8 shrink-0 place-items-center rounded-sm text-muted-foreground hover:bg-accent hover:text-primary">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {l.color}
                      {l.size ? ` · ${l.size}` : ""}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QtyStepper size="sm" value={l.qty} onChange={(v) => updateQty(l.key, v)} />
                      <span className="text-sm font-semibold tabular-nums">{formatINR(l.lineTotal)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t bg-background px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="eyebrow">Subtotal</span>
                <span className="text-lg font-bold tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <p className="text-xs text-muted-foreground">Shipping & coupons calculated at checkout.</p>
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="outline" onClick={close}>
                  <Link to="/cart">View cart</Link>
                </Button>
                <Button asChild onClick={close}>
                  <Link to="/checkout">Checkout</Link>
                </Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
