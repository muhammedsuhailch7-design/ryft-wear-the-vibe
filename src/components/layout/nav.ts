import type { ShopCollection } from "@/data/products";

export const NAV_LINKS: { label: string; collection: ShopCollection }[] = [
  { label: "New Arrivals", collection: "new-arrivals" },
  { label: "Belts", collection: "belts" },
  { label: "Caps", collection: "caps" },
  { label: "Wallets", collection: "wallets" },
  { label: "Chains", collection: "chains" },
  { label: "Sale", collection: "sale" },
];

export const STORE = {
  name: "Ryft",
  address: ["Ryft Accessories, 12/340 Logan's Road", "Near Old Bus Stand, Thalassery", "Kannur, Kerala 670101"],
  phone: "+91 98765 43210",
  whatsapp: "https://wa.me/919876543210",
  email: "hello@ryft.in",
  instagram: "@ryft.thalassery",
};
