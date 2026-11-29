import beltBlack from "@/assets/p-belt-black.jpg";
import beltBraided from "@/assets/p-belt-braided.jpg";
import beltCanvas from "@/assets/p-belt-canvas.jpg";
import capSnapback from "@/assets/p-cap-snapback.jpg";
import capBeige from "@/assets/p-cap-beige.jpg";
import capTrucker from "@/assets/p-cap-trucker.jpg";
import walletBlack from "@/assets/p-wallet-black.jpg";
import walletCard from "@/assets/p-wallet-card.jpg";
import walletZip from "@/assets/p-wallet-zip.jpg";
import chainCuban from "@/assets/p-chain-cuban.jpg";
import chainRope from "@/assets/p-chain-rope.jpg";
import chainPendant from "@/assets/p-chain-pendant.jpg";
import catBelts from "@/assets/cat-belts.jpg";
import catCaps from "@/assets/cat-caps.jpg";
import catWallets from "@/assets/cat-wallets.jpg";
import catChains from "@/assets/cat-chains.jpg";
import flatlay from "@/assets/flatlay.jpg";
import promoCaps from "@/assets/promo-caps.jpg";
import heroImg from "@/assets/hero.jpg";

export type CategorySlug = "belts" | "caps" | "wallets" | "chains";

export type ProductColor = { name: string; hex: string };

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  price: number;
  compareAt?: number;
  images: string[];
  colors: ProductColor[];
  material: string;
  sizes?: string[];
  isNew: boolean;
  isBestSeller?: boolean;
  popularity: number;
  addedOn: string;
  description: string;
  details: string[];
};

export const CATEGORIES: { slug: CategorySlug; name: string; image: string; blurb: string }[] = [
  { slug: "belts", name: "Belts", image: catBelts, blurb: "Leather, braided & canvas" },
  { slug: "caps", name: "Caps", image: catCaps, blurb: "Snapbacks, dad caps, truckers" },
  { slug: "wallets", name: "Wallets", image: catWallets, blurb: "Bifolds & card holders" },
  { slug: "chains", name: "Chains", image: catChains, blurb: "Cuban, rope & pendants" },
];

const C = {
  black: { name: "Black", hex: "#111111" },
  brown: { name: "Brown", hex: "#5a3826" },
  tan: { name: "Tan", hex: "#b07a46" },
  olive: { name: "Olive", hex: "#56603a" },
  beige: { name: "Beige", hex: "#d9c9a8" },
  navy: { name: "Navy", hex: "#1e2a5e" },
  silver: { name: "Silver", hex: "#c0c2c4" },
  gold: { name: "Gold", hex: "#d4a437" },
};

const BELT_SIZES = ["30", "32", "34", "36", "38"];
const CHAIN_SIZES = ['18"', '20"', '22"'];

export const PRODUCTS: Product[] = [
  {
    id: "p01",
    slug: "classic-leather-belt",
    name: "Classic Leather Belt",
    category: "belts",
    price: 1299,
    images: [beltBlack, catBelts, heroImg],
    colors: [C.black, C.brown],
    material: "Genuine Leather",
    sizes: BELT_SIZES,
    isNew: false,
    popularity: 96,
    addedOn: "2026-09-02",
    description:
      "A wardrobe staple. Full-grain leather with a brushed silver pin buckle that goes from denim to formals without missing a beat.",
    details: ["35mm width", "Full-grain leather", "Brushed nickel-free buckle", "Made in India"],
  },
  {
    id: "p02",
    slug: "braided-leather-belt",
    name: "Braided Leather Belt",
    category: "belts",
    price: 1499,
    compareAt: 1899,
    images: [beltBraided, catBelts, flatlay],
    colors: [C.tan, C.brown],
    material: "Genuine Leather",
    sizes: BELT_SIZES,
    isNew: false,
    popularity: 81,
    addedOn: "2026-08-14",
    description:
      "Hand-woven leather strands with an antique brass buckle. Stretch-fit weave means every hole is the right hole.",
    details: ["32mm width", "Hand-braided leather", "Antique brass buckle", "Fits any notch"],
  },
  {
    id: "p03",
    slug: "canvas-web-belt",
    name: "Canvas Web Belt",
    category: "belts",
    price: 599,
    images: [beltCanvas, catBelts, flatlay],
    colors: [C.olive, C.black, C.navy],
    material: "Canvas",
    sizes: ["Free Size"],
    isNew: true,
    popularity: 74,
    addedOn: "2026-11-05",
    description:
      "Utility-inspired canvas web belt with a matte black slide buckle. Lightweight, adjustable and built for everyday wear.",
    details: ["38mm width", "Heavy cotton canvas", "Matte black slide buckle", "Adjustable — free size"],
  },
  {
    id: "p04",
    slug: "blank-snapback-cap",
    name: "Blank Snapback Cap",
    category: "caps",
    price: 639,
    compareAt: 799,
    images: [capSnapback, heroImg, flatlay],
    colors: [C.black, C.navy],
    material: "Cotton",
    sizes: ["Free Size"],
    isNew: false,
    popularity: 98,
    addedOn: "2026-07-20",
    description:
      "Structured six-panel snapback with a flat brim. Clean, logo-free and ready to anchor any fit.",
    details: ["Structured high crown", "Flat brim", "Adjustable snap closure", "100% cotton twill"],
  },
  {
    id: "p05",
    slug: "washed-dad-cap",
    name: "Washed Dad Cap",
    category: "caps",
    price: 559,
    compareAt: 699,
    images: [capBeige, catCaps, flatlay],
    colors: [C.beige, C.black, C.olive],
    material: "Cotton",
    sizes: ["Free Size"],
    isNew: true,
    popularity: 90,
    addedOn: "2026-11-09",
    description:
      "Soft unstructured cap in garment-washed cotton with a curved brim. Broken-in from day one.",
    details: ["Unstructured low profile", "Curved brim", "Metal buckle strap", "Garment-washed cotton"],
  },
  {
    id: "p06",
    slug: "mesh-trucker-cap",
    name: "Mesh Trucker Cap",
    category: "caps",
    price: 599,
    compareAt: 749,
    images: [capTrucker, promoCaps, flatlay],
    colors: [C.navy, C.black],
    material: "Polyester Mesh",
    sizes: ["Free Size"],
    isNew: true,
    popularity: 85,
    addedOn: "2026-11-01",
    description:
      "Breathable mesh-back trucker made for Kerala heat. Foam-free front panel keeps it light.",
    details: ["Mesh back panels", "Pre-curved brim", "Snapback closure", "Breathable build"],
  },
  {
    id: "p07",
    slug: "slim-bifold-wallet",
    name: "Slim Bifold Wallet",
    category: "wallets",
    price: 999,
    images: [walletBlack, catWallets, flatlay],
    colors: [C.black, C.brown],
    material: "Genuine Leather",
    isNew: false,
    popularity: 94,
    addedOn: "2026-06-11",
    description:
      "Six card slots, a full-length note pocket and nothing extra. Slim enough to forget it's in your back pocket.",
    details: ["6 card slots", "Note compartment", "RFID-blocking lining", "11 × 9 cm"],
  },
  {
    id: "p08",
    slug: "minimal-card-holder",
    name: "Minimal Card Holder",
    category: "wallets",
    price: 449,
    images: [walletCard, catWallets, flatlay],
    colors: [C.tan, C.black],
    material: "Genuine Leather",
    isNew: true,
    popularity: 79,
    addedOn: "2026-11-12",
    description:
      "For days when you only need your cards. Two outer slots and a centre pocket in vegetable-tanned leather.",
    details: ["3 compartments", "Vegetable-tanned leather", "Hand-stitched edges", "10 × 7 cm"],
  },
  {
    id: "p09",
    slug: "zip-around-wallet",
    name: "Zip-Around Wallet",
    category: "wallets",
    price: 1199,
    compareAt: 1499,
    images: [walletZip, catWallets, flatlay],
    colors: [C.brown, C.black],
    material: "Genuine Leather",
    isNew: false,
    popularity: 70,
    addedOn: "2026-05-03",
    description:
      "Everything zipped in — cards, cash and coins. A secure metal zip keeps it all together on the move.",
    details: ["12 card slots", "Zip coin pocket", "Metal zip closure", "19 × 10 cm"],
  },
  {
    id: "p10",
    slug: "cuban-link-chain",
    name: "Cuban Link Chain",
    category: "chains",
    price: 1799,
    images: [chainCuban, catChains, heroImg],
    colors: [C.silver, C.gold],
    material: "Stainless Steel",
    sizes: CHAIN_SIZES,
    isNew: false,
    popularity: 97,
    addedOn: "2026-07-01",
    description:
      "Heavy 10mm cuban links in 316L stainless steel. Won't tarnish, won't fade, won't quit.",
    details: ["10mm link width", "316L stainless steel", "Box clasp", "Tarnish & water resistant"],
  },
  {
    id: "p11",
    slug: "gold-rope-chain",
    name: "Gold Rope Chain",
    category: "chains",
    price: 2499,
    images: [chainRope, catChains, flatlay],
    colors: [C.gold],
    material: "Gold-plated Steel",
    sizes: CHAIN_SIZES,
    isNew: true,
    popularity: 88,
    addedOn: "2026-11-10",
    description:
      "18K gold-plated rope twist that catches every bit of light. Layer it or wear it solo.",
    details: ["5mm rope twist", "18K gold plating", "Lobster clasp", "Hypoallergenic"],
  },
  {
    id: "p12",
    slug: "dog-tag-ball-chain",
    name: "Dog Tag Ball Chain",
    category: "chains",
    price: 399,
    images: [chainPendant, catChains, flatlay],
    colors: [C.black, C.silver],
    material: "Stainless Steel",
    sizes: ['24"'],
    isNew: false,
    popularity: 76,
    addedOn: "2026-04-22",
    description:
      "Matte black ball chain with a blank square tag. Minimal, tough and made for layering.",
    details: ["2.4mm ball chain", "Matte black finish", "Blank square tag", "Connector clasp"],
  },
];

export const getProduct = (slug: string) => PRODUCTS.find((p) => p.slug === slug);
export const getProductById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const isOnSale = (p: Product) => !!p.compareAt && p.compareAt > p.price;
export const discountPercent = (p: Product) =>
  p.compareAt ? Math.round(((p.compareAt - p.price) / p.compareAt) * 100) : 0;

export const MAX_PRICE = 2500;
export const ALL_COLORS = Object.values(C);
export const ALL_MATERIALS = Array.from(new Set(PRODUCTS.map((p) => p.material)));
export const ALL_SIZES = Array.from(new Set(PRODUCTS.flatMap((p) => p.sizes ?? [])));

export type ShopCollection = CategorySlug | "new-arrivals" | "sale";
export const COLLECTIONS: Record<ShopCollection, { title: string; description: string }> = {
  "new-arrivals": { title: "New Arrivals", description: "Fresh drops, just landed in Thalassery." },
  belts: { title: "Belts", description: "Leather, braided and canvas belts for every fit." },
  caps: { title: "Caps", description: "Snapbacks, dad caps and truckers — flat 20% off." },
  wallets: { title: "Wallets", description: "Slim bifolds, card holders and zip wallets." },
  chains: { title: "Chains", description: "Cuban, rope and pendant chains that don't tarnish." },
  sale: { title: "Sale", description: "Marked down, still on vibe." },
};

export function productsForCollection(c: ShopCollection | undefined): Product[] {
  if (!c) return PRODUCTS;
  if (c === "new-arrivals") return PRODUCTS.filter((p) => p.isNew);
  if (c === "sale") return PRODUCTS.filter(isOnSale);
  return PRODUCTS.filter((p) => p.category === c);
}
