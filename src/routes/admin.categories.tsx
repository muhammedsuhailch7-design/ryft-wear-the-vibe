import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowUp,
  Edit2,
  FolderTree,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { useShop, type CategoryTile } from "@/store/shop";
import { syncCategories } from "@/lib/admin-sync";
import { slugify, tileImage, tileImageSource, uniqueSlug } from "@/lib/categories";
import { safeImageUrl } from "@/lib/placeholder";

export const Route = createFileRoute("/admin/categories")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Categories Manager — RYFT Admin" },
      { name: "description", content: "Manage categories manager for the RYFT fashion accessories store." },
      { property: "og:title", content: "Categories Manager \u2014 RYFT Admin" },
      { property: "og:description", content: "Manage categories manager for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminCategoriesManager,
});

function AdminCategoriesManager() {
  const shop = useShop();
  const categories = shop.categoryTiles;
  const products = shop.products;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryTile | null>(null);

  const handleOpenAdd = () => {
    setEditingCat({
      id: `cat-${Date.now()}`,
      slug: "",
      name: "",
      image: "",
      imageSource: "product",
      blurb: "",
      visibleInMenu: true,
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: CategoryTile) => {
    setEditingCat({ ...c });
    setIsModalOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat) return;

    const name = editingCat.name.trim();
    if (!name) {
      toast.error("Enter a category name");
      return;
    }
    const created = !categories.some((c) => c.id === editingCat.id);
    if (created) {
      // The URL is made from the name once, then never changes, so links and products keep working.
      const slug = uniqueSlug(name, categories);
      const { id: _id, ...rest } = editingCat;
      shop.addCategoryTile({ ...rest, name, slug });
    } else {
      shop.updateCategoryTiles(categories.map((c) => (c.id === editingCat.id ? { ...editingCat, name, slug: c.slug } : c)));
    }
    setIsModalOpen(false);
    void syncCategories().then((ok) => {
      if (ok) toast.success(created ? "Category created successfully" : "Category updated successfully");
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Delete category "${name}"? Products in this category will remain.`)) {
      shop.deleteCategoryTile(id);
      void syncCategories().then((ok) => {
        if (ok) toast.success("Category deleted");
      });
    }
  };

  const moveCat = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    shop.updateCategoryTiles(copy);
    void syncCategories();
  };

  return (
    <div className="p-5 md:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Category Manager
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add, edit, upload banner images, reorder sequence, and toggle visibility in navigation.
          </p>
        </div>

        <Button onClick={handleOpenAdd} size="sm" className="gap-1.5 font-bold uppercase tracking-wider text-xs">
          <Plus className="size-3.5" /> Add Category
        </Button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((c, idx) => {
          const productCount = products.filter((p) => p.category === c.slug).length;
          return (
            <div key={c.id} className="rounded-sm border bg-card p-4 shadow-sm space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-secondary">#{idx + 1}</span>
                    <h3 className="font-bold text-sm text-foreground">{c.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveCat(idx, "up")}
                      disabled={idx === 0}
                      className="p-1 rounded hover:bg-surface disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCat(idx, "down")}
                      disabled={idx === categories.length - 1}
                      className="p-1 rounded hover:bg-surface disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="aspect-[3/4] rounded overflow-hidden bg-surface border mb-3">
                  <img
                    src={safeImageUrl(tileImage(c, products), c.name, 896, 1152)}
                    alt={c.name}
                    className="size-full object-cover"
                  />
                </div>

                <div className="space-y-1 text-xs">
                  <p className="text-muted-foreground line-clamp-1">{c.blurb}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">URL: /shop/{c.slug}</p>
                  <p className="text-[11px] font-semibold text-secondary">{productCount} products assigned</p>
                </div>
              </div>

              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">In Header Menu:</span>
                  <span className={`font-semibold ${c.visibleInMenu ? "text-emerald-600" : "text-muted-foreground"}`}>
                    {c.visibleInMenu ? "Visible" : "Hidden"}
                  </span>
                </div>

                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => handleOpenEdit(c)} className="w-full text-xs h-8">
                    <Edit2 className="size-3" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(c.id, c.name)}
                    className="text-muted-foreground hover:text-destructive h-8 px-2"
                    title="Delete"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Category Dialog */}
      {editingCat && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display-italic text-2xl text-secondary">
                {categories.some((c) => c.id === editingCat.id) ? "Edit Category" : "Add Category"}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSaveCategory} className="space-y-4 pt-2">
              <div>
                <Label className="text-xs font-semibold">Tile picture</Label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {([
                    ["product", "Use first product's image"],
                    ["upload", "Upload an image"],
                  ] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setEditingCat({ ...editingCat, imageSource: value })}
                      aria-pressed={tileImageSource(editingCat) === value}
                      className={`h-9 rounded border px-2 text-xs font-semibold ${
                        tileImageSource(editingCat) === value ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {tileImageSource(editingCat) === "upload" ? (
                <div className="mx-auto w-full max-w-[220px]">
                  <ImageUploader
                    label="Category Tile Image (896x1152)"
                    value={editingCat.image}
                    onChange={(img) => setEditingCat({ ...editingCat, image: img })}
                    placeholderLabel={`${editingCat.name} 896x1152`}
                    aspectRatio="portrait"
                  />
                </div>
              ) : (
                <div className="mx-auto aspect-[3/4] w-full max-w-[220px] overflow-hidden rounded border bg-surface">
                  <img
                    src={safeImageUrl(tileImage(editingCat, products), editingCat.name || "Category", 896, 1152)}
                    alt=""
                    className="size-full object-cover"
                  />
                  <p className="sr-only">Preview of the first product image in this category</p>
                </div>
              )}
              {tileImageSource(editingCat) === "product" && !tileImage(editingCat, products) && (
                <p className="text-[11px] text-muted-foreground">
                  No published product in this category yet. The tile stays off the homepage until it has one, or switch to uploading an image.
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="cat-edit-name" className="text-xs font-semibold">Name</Label>
                  <Input
                    id="cat-edit-name"
                    required
                    value={editingCat.name}
                    onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
                    placeholder="e.g. Bracelets"
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold">Page URL</Label>
                  <p className="mt-1 flex h-9 items-center rounded border bg-muted px-3 font-mono text-[11px] text-muted-foreground">
                    /shop/{categories.some((c) => c.id === editingCat.id)
                      ? editingCat.slug
                      : slugify(editingCat.name) || "…"}
                  </p>
                </div>
              </div>

              <div>
                <Label htmlFor="cat-edit-blurb" className="text-xs font-semibold">Subtitle / Blurb</Label>
                <Input
                  id="cat-edit-blurb"
                  value={editingCat.blurb}
                  onChange={(e) => setEditingCat({ ...editingCat, blurb: e.target.value })}
                  placeholder="e.g. Leather, braided & canvas"
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div className="flex items-center justify-between border-t pt-3">
                <div className="flex items-center gap-2">
                  <Switch
                    id="cat-edit-menu"
                    checked={editingCat.visibleInMenu}
                    onCheckedChange={(val) => setEditingCat({ ...editingCat, visibleInMenu: val })}
                  />
                  <Label htmlFor="cat-edit-menu" className="text-xs font-semibold">Visible in Navbar</Label>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="cat-edit-active"
                    checked={editingCat.active}
                    onCheckedChange={(val) => setEditingCat({ ...editingCat, active: val })}
                  />
                  <Label htmlFor="cat-edit-active" className="text-xs font-semibold">Active</Label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit">Save Category</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
