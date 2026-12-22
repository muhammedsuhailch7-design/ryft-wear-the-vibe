import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  Check,
  Edit2,
  Filter,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { useShop, type Product } from "@/store/shop";
import { formatINR } from "@/lib/pricing";
import { safeImageUrl } from "@/lib/placeholder";
import { removeProducts, syncCategories, syncProducts } from "@/lib/admin-sync";
import { uniqueSlug } from "@/lib/categories";

export const Route = createFileRoute("/admin/products")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Products Manager — RYFT Admin" },
      { name: "description", content: "Manage products manager for the RYFT fashion accessories store." },
      { property: "og:title", content: "Products Manager \u2014 RYFT Admin" },
      { property: "og:description", content: "Manage products manager for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminProductsManager,
});

type ExtendedProduct = Product & { stock: number; isPublished: boolean };

function AdminProductsManager() {
  const shop = useShop();
  const products = shop.products;
  const categories = shop.categoryTiles;

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState<string>("belts");
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [price, setPrice] = useState<number>(999);
  const [compareAt, setCompareAt] = useState<number | undefined>(undefined);
  const [material, setMaterial] = useState("Genuine Leather");
  const [stock, setStock] = useState<number>(20);
  const [isNew, setIsNew] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([""]);
  const [colorsText, setColorsText] = useState("Black:#111111, Brown:#5A3826");
  const [sizesText, setSizesText] = useState("30, 32, 34, 36, 38");

  // Filtered Products
  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.material.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === "all" || p.category === categoryFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "published" && p.isPublished) ||
      (statusFilter === "draft" && !p.isPublished) ||
      (statusFilter === "low-stock" && p.stock <= 5);

    return matchesSearch && matchesCat && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setCategory("belts");
    setPrice(999);
    setCompareAt(undefined);
    setMaterial("Full-grain Leather");
    setStock(25);
    setIsNew(true);
    setIsBestSeller(false);
    setIsPublished(true);
    setDescription("High quality streetwear fashion accessory crafted for daily wear.");
    setImages([""]);
    setColorsText("Black:#111111, Silver:#C0C2C4");
    setSizesText("Free Size");
    setAddingCategory(false);
    setNewCategoryName("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: ExtendedProduct) => {
    setEditingId(p.id);
    setName(p.name);
    setSlug(p.slug);
    setCategory(p.category);
    setPrice(p.price);
    setCompareAt(p.compareAt);
    setMaterial(p.material);
    setStock(p.stock ?? 20);
    setIsNew(Boolean(p.isNew));
    setIsBestSeller(Boolean(p.isBestSeller));
    setIsPublished(p.isPublished ?? true);
    setDescription(p.description);
    setImages(p.images && p.images.length > 0 ? [...p.images] : [""]);
    setColorsText(p.colors.map((c) => `${c.name}:${c.hex}`).join(", "));
    setSizesText(p.sizes ? p.sizes.join(", ") : "");
    setAddingCategory(false);
    setNewCategoryName("");
    setIsModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    // Parse colors
    const parsedColors = colorsText
      .split(",")
      .map((c) => {
        const [cName, cHex] = c.split(":");
        return cName ? { name: cName.trim(), hex: cHex ? cHex.trim() : "#111111" } : null;
      })
      .filter((c): c is { name: string; hex: string } => !!c);

    // Parse sizes
    const parsedSizes = sizesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const validImages = images.filter((img) => img && img.trim() !== "");
    const finalImages = validImages.length > 0 ? validImages : [safeImageUrl(null, name)];

    const generatedSlug =
      slug.trim() ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const productPayload: Omit<ExtendedProduct, "id"> = {
      name,
      slug: generatedSlug,
      category: category as any,
      price: Number(price),
      compareAt: compareAt ? Number(compareAt) : undefined,
      material,
      stock: Number(stock),
      isNew,
      isBestSeller,
      isPublished,
      description,
      images: finalImages,
      colors: parsedColors.length > 0 ? parsedColors : [{ name: "Standard", hex: "#111111" }],
      sizes: parsedSizes.length > 0 ? parsedSizes : undefined,
      details: ["Streetwear certified", "Premium hardware", "Made for Indian streets"],
      popularity: isBestSeller ? 98 : 80,
      addedOn: new Date().toISOString().split("T")[0],
    };

    const productId = editingId ?? `p-${Date.now().toString().slice(-4)}`;
    if (editingId) {
      shop.updateProduct(editingId, productPayload);
    } else {
      shop.addProduct({ ...productPayload, id: productId });
    }
    setIsModalOpen(false);
    void syncProducts([productId]).then((ok) => {
      if (ok) toast.success(editingId ? "Product updated successfully" : "New product created");
    });
  };

  const handleCreateCategory = () => {
    const name = newCategoryName.trim();
    if (!name) {
      toast.error("Enter a category name");
      return;
    }
    const slug = uniqueSlug(name, shop.categoryTiles);
    shop.addCategoryTile({ slug, name, image: "", imageSource: "product", blurb: "", visibleInMenu: true, active: true });
    setCategory(slug);
    setAddingCategory(false);
    setNewCategoryName("");
    void syncCategories().then((ok) => {
      if (ok) toast.success(`Category "${name}" created. Its tile uses the first product image.`);
    });
  };

  // Bulk actions
  const handleBulkPublish = (published: boolean) => {
    const ids = [...selectedIds];
    ids.forEach((id) => shop.updateProduct(id, { isPublished: published }));
    setSelectedIds([]);
    void syncProducts(ids).then((ok) => {
      if (ok) toast.success(`Updated ${ids.length} products`);
    });
  };

  const handleBulkDelete = () => {
    if (confirm(`Are you sure you want to delete ${selectedIds.length} products?`)) {
      const ids = [...selectedIds];
      ids.forEach((id) => shop.deleteProduct(id));
      setSelectedIds([]);
      void removeProducts(ids).then((ok) => {
        if (ok) toast.success(`Deleted ${ids.length} products`);
      });
    }
  };

  return (
    <div className="p-5 md:p-8 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Product Catalog
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add, update inventory, upload images, and control catalog visibility.
          </p>
        </div>

        <Button onClick={handleOpenAdd} size="sm" className="gap-1.5 font-bold uppercase tracking-wider text-xs">
          <Plus className="size-3.5" /> Add New Product
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded border shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Search product by name, slug..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs"
            />
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-36 text-xs">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="published">Published Only</SelectItem>
              <SelectItem value="draft">Drafts Only</SelectItem>
              <SelectItem value="low-stock">Low Stock (≤5)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Bulk Action Buttons */}
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 bg-surface p-1 rounded border">
            <span className="text-[11px] font-bold text-secondary px-2">
              {selectedIds.length} selected
            </span>
            <Button size="sm" variant="outline" onClick={() => handleBulkPublish(true)} className="h-7 text-xs">
              Publish
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleBulkPublish(false)} className="h-7 text-xs">
              Draft
            </Button>
            <Button size="sm" variant="outline" onClick={handleBulkDelete} className="h-7 text-xs text-destructive hover:bg-destructive/10">
              Delete
            </Button>
          </div>
        )}
      </div>

      {/* Product List Table */}
      <div className="rounded-sm border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted-foreground uppercase tracking-wider text-[10px] border-b">
              <tr>
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === filtered.length && filtered.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) setSelectedIds(filtered.map((p) => p.id));
                      else setSelectedIds([]);
                    }}
                  />
                </th>
                <th className="p-3">Product</th>
                <th className="p-3">Category</th>
                <th className="p-3">Price</th>
                <th className="p-3">Stock</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    No products found matching criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-surface/50">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedIds([...selectedIds, p.id]);
                          else setSelectedIds(selectedIds.filter((id) => id !== p.id));
                        }}
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={safeImageUrl(p.images[0], p.name, 100, 100)}
                          alt=""
                          className="size-11 rounded object-cover bg-surface border"
                        />
                        <div>
                          <p className="font-bold text-foreground text-xs">{p.name}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="text-[11px] text-muted-foreground font-mono">/{p.slug}</span>
                            {p.isNew && (
                              <span className="rounded bg-highlight px-1.5 py-0.2 text-[9px] font-bold text-highlight-foreground uppercase">
                                NEW
                              </span>
                            )}
                            {p.isBestSeller && (
                              <span className="rounded bg-secondary px-1.5 py-0.2 text-[9px] font-bold text-highlight uppercase">
                                BEST SELLER
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 uppercase font-semibold text-secondary">
                      {p.category}
                    </td>
                    <td className="p-3 tabular-nums font-bold">
                      {formatINR(p.price)}
                      {p.compareAt && (
                        <span className="text-[11px] line-through text-muted-foreground ml-1">
                          {formatINR(p.compareAt)}
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span className={`font-semibold ${p.stock <= 5 ? "text-red-600 font-bold" : "text-foreground"}`}>
                        {p.stock} units
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          p.isPublished
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-surface text-muted-foreground border"
                        }`}
                      >
                        {p.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenEdit(p)}
                          className="h-7 w-7 p-0"
                          title="Edit"
                        >
                          <Edit2 className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (confirm(`Delete ${p.name}?`)) {
                              shop.deleteProduct(p.id);
                              void removeProducts([p.id]).then((ok) => {
                                if (ok) toast.success("Product deleted");
                              });
                            }
                          }}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-y-auto pr-3">
          <DialogHeader>
            <DialogTitle className="font-display-italic text-2xl text-secondary">
              {editingId ? "Edit Product" : "Add New Fashion Accessory"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveProduct} className="space-y-4 pt-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="prod-name" className="text-xs font-semibold">Product Name</Label>
                <Input
                  id="prod-name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingId) {
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/(^-|-$)/g, "")
                      );
                    }
                  }}
                  placeholder="e.g. Vintage Leather Belt"
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="prod-slug" className="text-xs font-semibold">URL Slug</Label>
                <Input
                  id="prod-slug"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. vintage-leather-belt"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="prod-cat" className="text-xs font-semibold">Category</Label>
                <select
                  id="prod-cat"
                  value={addingCategory ? "__new__" : category}
                  onChange={(e) => {
                    if (e.target.value === "__new__") {
                      setAddingCategory(true);
                    } else {
                      setAddingCategory(false);
                      setCategory(e.target.value);
                    }
                  }}
                  className="mt-1 flex h-9 w-full rounded border bg-background px-3 py-1 text-xs"
                >
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                  <option value="__new__">+ New category…</option>
                </select>
                {addingCategory && (
                  <div className="mt-2 flex gap-2">
                    <Input
                      autoFocus
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleCreateCategory();
                        }
                      }}
                      placeholder="New category name"
                      className="h-9 text-xs"
                    />
                    <Button type="button" size="sm" onClick={handleCreateCategory}>
                      Add
                    </Button>
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="prod-price" className="text-xs font-semibold">Selling Price (₹)</Label>
                <Input
                  id="prod-price"
                  type="number"
                  required
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="prod-compare" className="text-xs font-semibold">Original Price (₹ Compare At)</Label>
                <Input
                  id="prod-compare"
                  type="number"
                  value={compareAt || ""}
                  onChange={(e) => setCompareAt(e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 1499"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="prod-mat" className="text-xs font-semibold">Material / Hardware</Label>
                <Input
                  id="prod-mat"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="e.g. 316L Stainless Steel / Full-grain Leather"
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="prod-stock" className="text-xs font-semibold">Stock Inventory</Label>
                <Input
                  id="prod-stock"
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="prod-desc" className="text-xs font-semibold">Description</Label>
              <Textarea
                id="prod-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            {/* Colors and Sizes */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="prod-colors" className="text-xs font-semibold">
                  Colors (Format: Name:HexCode, ...)
                </Label>
                <Input
                  id="prod-colors"
                  value={colorsText}
                  onChange={(e) => setColorsText(e.target.value)}
                  placeholder="Black:#111111, Silver:#C0C2C4"
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div>
                <Label htmlFor="prod-sizes" className="text-xs font-semibold">
                  Sizes (Comma separated)
                </Label>
                <Input
                  id="prod-sizes"
                  value={sizesText}
                  onChange={(e) => setSizesText(e.target.value)}
                  placeholder="30, 32, 34, 36 (or Free Size)"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            {/* Product Images (Primary + Secondary) */}
            <div className="space-y-3 border-t pt-3">
              <Label className="text-xs font-semibold">Product Images</Label>
              <div className="grid gap-3 sm:grid-cols-2">
                <ImageUploader
                  label="Primary Photo (Front)"
                  value={images[0] || ""}
                  onChange={(img) => {
                    const copy = [...images];
                    copy[0] = img;
                    setImages(copy);
                  }}
                  placeholderLabel="Product Front 896x1152"
                  aspectRatio="portrait"
                />

                <ImageUploader
                  label="Secondary Photo (Hover Swap)"
                  value={images[1] || ""}
                  onChange={(img) => {
                    const copy = [...images];
                    copy[1] = img;
                    setImages(copy);
                  }}
                  placeholderLabel="Product Hover 896x1152"
                  aspectRatio="portrait"
                />
              </div>
            </div>

            <div className="rounded-sm border bg-surface/50 p-3 space-y-3">
              <Label className="text-xs font-semibold text-secondary uppercase tracking-wider">Product Badges & Curation</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded border bg-card p-2.5">
                  <div>
                    <Label htmlFor="prod-new" className="text-xs font-semibold block cursor-pointer">Mark as "NEW" Drop</Label>
                    <p className="text-[11px] text-muted-foreground">Adds NEW badge & ranks in New Arrivals</p>
                  </div>
                  <Switch id="prod-new" checked={isNew} onCheckedChange={setIsNew} />
                </div>

                <div className="flex items-center justify-between rounded border bg-card p-2.5">
                  <div>
                    <Label htmlFor="prod-best" className="text-xs font-semibold block cursor-pointer">Mark as "BEST SELLER"</Label>
                    <p className="text-[11px] text-muted-foreground">Adds Best Seller badge & ranks in Best Sellers</p>
                  </div>
                  <Switch id="prod-best" checked={isBestSeller} onCheckedChange={setIsBestSeller} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t pt-3">
              <div className="flex items-center gap-2">
                <Switch id="prod-pub" checked={isPublished} onCheckedChange={setIsPublished} />
                <Label htmlFor="prod-pub" className="text-xs font-semibold">Published in Store</Label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingId ? "Update Product" : "Save Product"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
