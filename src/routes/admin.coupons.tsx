import { createFileRoute } from "@tanstack/react-router";
import { Edit2, Plus, Tag, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useShop, type Coupon } from "@/store/shop";
import { removeCoupon, syncCoupon } from "@/lib/admin-sync";
import { formatINR } from "@/lib/pricing";

export const Route = createFileRoute("/admin/coupons")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Coupons Manager — RYFT Admin" },
      { name: "description", content: "Manage coupons manager for the RYFT fashion accessories store." },
      { property: "og:title", content: "Coupons Manager \u2014 RYFT Admin" },
      { property: "og:description", content: "Manage coupons manager for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminCouponsManager,
});

function AdminCouponsManager() {
  const shop = useShop();
  const coupons = shop.coupons;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [type, setType] = useState<"percent" | "flat">("percent");
  const [value, setValue] = useState<number>(10);
  const [minOrder, setMinOrder] = useState<number>(999);
  const [expiry, setExpiry] = useState("2026-12-31");
  const [active, setActive] = useState(true);

  const handleOpenAdd = () => {
    setEditingCode(null);
    setCode("");
    setLabel("Special festive discount");
    setType("percent");
    setValue(15);
    setMinOrder(999);
    setExpiry("2026-12-31");
    setActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: Coupon) => {
    setEditingCode(c.code);
    setCode(c.code);
    setLabel(c.label);
    setType(c.type);
    setValue(c.value);
    setMinOrder(c.minOrder);
    setExpiry(c.expiry || "2026-12-31");
    setActive(c.active);
    setIsModalOpen(true);
  };

  const handleSaveCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;

    const couponPayload: Coupon = {
      code: cleanCode,
      label,
      type,
      value: Number(value),
      minOrder: Number(minOrder),
      expiry,
      active,
    };

    const renamedFrom = editingCode && editingCode !== cleanCode ? editingCode : null;
    if (editingCode) {
      shop.updateCoupon(editingCode, couponPayload);
    } else {
      shop.addCoupon(couponPayload);
    }
    setIsModalOpen(false);
    void (async () => {
      if (renamedFrom && !(await removeCoupon(renamedFrom))) return;
      if (await syncCoupon(cleanCode)) toast.success(editingCode ? "Coupon updated successfully" : "Coupon created successfully");
    })();
  };

  const handleDelete = (cCode: string) => {
    if (confirm(`Delete coupon ${cCode}?`)) {
      shop.deleteCoupon(cCode);
      void removeCoupon(cCode).then((ok) => {
        if (ok) toast.success("Coupon deleted");
      });
    }
  };

  return (
    <div className="p-5 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Discount Coupons & Offers
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Create promotional codes, seasonal discounts, and minimum order conditions.
          </p>
        </div>

        <Button onClick={handleOpenAdd} size="sm" className="gap-1.5 font-bold uppercase tracking-wider text-xs">
          <Plus className="size-3.5" /> Add Coupon Code
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => (
          <div key={c.code} className="rounded-sm border bg-card p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-sm font-bold bg-highlight/20 text-secondary border border-highlight/40 px-2.5 py-0.5 rounded">
                  {c.code}
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${c.active ? "bg-emerald-100 text-emerald-800" : "bg-surface text-muted-foreground"}`}>
                  {c.active ? "Active" : "Disabled"}
                </span>
              </div>

              <h3 className="font-bold text-sm text-foreground">{c.label}</h3>

              <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                <p>
                  Discount:{" "}
                  <strong className="text-primary text-sm font-bold">
                    {c.type === "percent" ? `${c.value}% OFF` : `₹${c.value} FLAT OFF`}
                  </strong>
                </p>
                <p>
                  Minimum Order:{" "}
                  <strong className="text-foreground">{c.minOrder > 0 ? formatINR(c.minOrder) : "No minimum"}</strong>
                </p>
                {c.expiry && (
                  <p>
                    Valid until: <strong className="text-foreground">{c.expiry}</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="border-t pt-3 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Switch
                  checked={c.active}
                  onCheckedChange={(val) => {
                    shop.updateCoupon(c.code, { active: val });
                    void syncCoupon(c.code);
                  }}
                  id={`switch-${c.code}`}
                />
                <Label htmlFor={`switch-${c.code}`} className="text-xs text-muted-foreground">
                  {c.active ? "Live" : "Off"}
                </Label>
              </div>

              <div className="flex items-center gap-1">
                <Button size="sm" variant="outline" onClick={() => handleOpenEdit(c)} className="h-7 text-xs">
                  <Edit2 className="size-3 mr-1" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(c.code)}
                  className="h-7 px-2 text-muted-foreground hover:text-destructive"
                  title="Delete"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Coupon Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display-italic text-2xl text-secondary">
              {editingCode ? "Edit Coupon" : "Create Coupon"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveCoupon} className="space-y-4 pt-2">
            <div>
              <Label htmlFor="c-code" className="text-xs font-semibold">Coupon Code</Label>
              <Input
                id="c-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. VIBE15"
                className="mt-1 h-9 text-xs uppercase font-mono"
              />
            </div>

            <div>
              <Label htmlFor="c-label" className="text-xs font-semibold">Promotion Description</Label>
              <Input
                id="c-label"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. 15% off on your order"
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="c-type" className="text-xs font-semibold">Discount Type</Label>
                <select
                  id="c-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="mt-1 flex h-9 w-full rounded border bg-background px-3 py-1 text-xs"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="c-val" className="text-xs font-semibold">
                  {type === "percent" ? "Percentage (%)" : "Amount (₹)"}
                </Label>
                <Input
                  id="c-val"
                  type="number"
                  required
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="c-min" className="text-xs font-semibold">Min Order Subtotal (₹)</Label>
                <Input
                  id="c-min"
                  type="number"
                  value={minOrder}
                  onChange={(e) => setMinOrder(Number(e.target.value))}
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="c-exp" className="text-xs font-semibold">Expiry Date</Label>
                <Input
                  id="c-exp"
                  type="date"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t">
              <Switch id="c-act" checked={active} onCheckedChange={setActive} />
              <Label htmlFor="c-act" className="text-xs font-semibold">Active & Usable at Checkout</Label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button type="submit">{editingCode ? "Update Coupon" : "Save Coupon"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
