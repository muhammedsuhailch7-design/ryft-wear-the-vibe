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
  address: ["RYFT STORE", "Near Axis Bank, New Complex", "Graphe Tower, 1st Floor", "Thalassery, Kerala 670101"],
  phone: "+91 9207877079",
  whatsapp: "https://wa.me/919207877079",
  email: "",
  instagram: "@ryft.thalassery",
};
