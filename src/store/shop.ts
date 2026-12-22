import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { saveCustomerProfile, saveCustomerAddress, deleteCustomerAddress, saveCustomerFavorites } from "@/lib/customer-account";

import heroImg from "@/assets/hero.jpg";
import promoCaps from "@/assets/promo-caps.jpg";
import flatlay from "@/assets/flatlay.jpg";
import friends from "@/assets/gallery-friends.jpg";
import catBelts from "@/assets/cat-belts.jpg";
import catCaps from "@/assets/cat-caps.jpg";
import catWallets from "@/assets/cat-wallets.jpg";
import catChains from "@/assets/cat-chains.jpg";

import { CATEGORIES as DEFAULT_CATEGORIES, PRODUCTS as DEFAULT_PRODUCTS, type Product } from "@/data/products";
import type { DeliveryMethod } from "@/lib/pricing";
export type { DeliveryMethod, Product };

export type CartItem = { key: string; productId: string; color: string; size?: string; qty: number };

export type UserRole = "admin" | "customer";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: UserRole;
  createdAt: string;
};

export type Address = {
  id: string;
  label: string;
  name: string;
  phone: string;
  pincode: string;
  address: string;
  city: string;
  state: string;
  landmark?: string;
};

export const ORDER_STEPS = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered", "Cancelled"] as const;
export type OrderStatus = (typeof ORDER_STEPS)[number] | "Pending payment";

export type PaymentMethod = "upi" | "card" | "netbanking" | "cod" | "razorpay";

export type OrderItem = { productId: string; name: string; color: string; size?: string; qty: number; price: number; image?: string };

export type OrderReturn = {
  id: string;
  date: string;
  status: "requested" | "received" | "rejected";
  reason: string;
  note?: string;
  items: { productId: string; name: string; color: string; size?: string; qty: number; price: number }[];
  restocked: boolean;
  resolvedAt?: string;
};

export type RefundMethod = "razorpay" | "upi" | "bank" | "cash" | "other";

/** A record of money already sent back to the customer. Recording it does not move any money. */
export type OrderRefund = { id: string; date: string; amount: number; method: RefundMethod; reference?: string; note?: string };

export type Order = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  history: { status: OrderStatus; date: string; note?: string }[];
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  couponCode?: string;
  total: number;
  address: Omit<Address, "id" | "label">;
  customerName: string;
  customerPhone: string;
  email: string;
  deliveryMethod: DeliveryMethod;
  payment: PaymentMethod;
  paymentStatus?: "pending" | "paid";
  paymentTestMode?: boolean;
  returns?: OrderReturn[];
  refunds?: OrderRefund[];
  courierName?: string;
  trackingId?: string;
  etaFrom: string;
  etaTo: string;
};

export type HeroSlide = {
  id: string;
  imageDesktop: string;
  imageMobile?: string;
  headline: string;
  subtext: string;
  primaryBtnText: string;
  primaryBtnLink: string;
  secondaryBtnText: string;
  secondaryBtnLink: string;
  active: boolean;
};

export type CategoryTile = {
  id: string;
  slug: string;
  name: string;
  image: string;
  /** Where the tile picture comes from. Unset means "upload" when an image exists, else "product". */
  imageSource?: "upload" | "product";
  blurb: string;
  visibleInMenu: boolean;
  active: boolean;
};

export type HomepageSection = {
  id: string;
  name: string;
  title: string;
  subtitle?: string;
  visible: boolean;
  order: number;
};

export type PromoBannerConfig = {
  image: string;
  eyebrow: string;
  title: string;
  highlightText: string;
  subtext: string;
  buttonText: string;
  buttonLink: string;
  bgColor: string;
  textColor: string;
  active: boolean;
};

export type TrustItem = {
  id: string;
  icon: string;
  title: string;
  text: string;
  active: boolean;
};

export type InstagramItem = {
  id: string;
  image: string;
  link?: string;
};

export type Coupon = {
  code: string;
  label: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  expiry?: string;
  active: boolean;
};

export type StoreSettings = {
  storeName: string;
  tagline: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  expressShippingFee: number;
  addressLines: string[];
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
  youtube: string;
  aboutText: string;
  footerAbout: string;
  copyrightText: string;
};

export type AdminAuth = {
  name: string;
  email: string;
  phone: string;
  password: string;
};

export const DEFAULT_ADMIN_AUTH: AdminAuth = {
  name: "Ryft Store Owner",
  email: "admin@ryft.in",
  phone: "+91 90000 00001",
  password: "admin",
};

const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString();

const DEMO_ADDRESS: Address = {
  id: "addr-1",
  label: "Home",
  name: "Ryft Customer",
  phone: "9876543210",
  pincode: "670101",
  address: "12/340, Logan's Road",
  city: "Thalassery",
  state: "Kerala",
  landmark: "Near Old Bus Stand",
};

const { id: _id, label: _label, ...DEMO_SHIP } = DEMO_ADDRESS;

const DEFAULT_STORE_PRODUCTS: (Product & { stock: number; isPublished: boolean })[] = DEFAULT_PRODUCTS.map((p) => ({
  ...p,
  stock: 24,
  isPublished: true,
}));

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "hero-1",
    imageDesktop: heroImg,
    imageMobile: heroImg,
    headline: "Wear\nthe vibe",
    subtext: "Belts, caps, wallets and chains built for the street — picked in Thalassery, shipped anywhere in India.",
    primaryBtnText: "Shop New Arrivals",
    primaryBtnLink: "/shop/new-arrivals",
    secondaryBtnText: "Shop Belts",
    secondaryBtnLink: "/shop/belts",
    active: true,
  },
];

const DEFAULT_CATEGORY_TILES: CategoryTile[] = [
  { id: "cat-1", slug: "belts", name: "Belts", image: catBelts, blurb: "Leather, braided & canvas", visibleInMenu: true, active: true },
  { id: "cat-2", slug: "caps", name: "Caps", image: catCaps, blurb: "Snapbacks, dad caps, truckers", visibleInMenu: true, active: true },
  { id: "cat-3", slug: "wallets", name: "Wallets", image: catWallets, blurb: "Bifolds & card holders", visibleInMenu: true, active: true },
  { id: "cat-4", slug: "chains", name: "Chains", image: catChains, blurb: "Cuban, rope & pendants", visibleInMenu: true, active: true },
];

const DEFAULT_SECTIONS: HomepageSection[] = [
  { id: "hero", name: "Hero Banner", title: "Hero", visible: true, order: 1 },
  { id: "marquee", name: "Marquee Ribbon", title: "Wear the vibe", visible: true, order: 2 },
  { id: "categories", name: "Category Tiles", title: "Pick your piece", subtitle: "Shop by category", visible: true, order: 3 },
  { id: "newArrivals", name: "New Arrivals", title: "New Arrivals", subtitle: "Just dropped", visible: true, order: 4 },
  { id: "promoBanner", name: "Promo Split Banner", title: "Flat 20% off caps", subtitle: "Limited time · Caps week", visible: true, order: 5 },
  { id: "bestSellers", name: "Best Sellers", title: "Best Sellers", subtitle: "Most loved", visible: true, order: 6 },
  { id: "trustStrip", name: "Trust Strip", title: "Why shop with Ryft", subtitle: "Guaranteed quality & service", visible: true, order: 7 },
  { id: "instagramGallery", name: "Instagram Gallery", title: "Seen on the street", subtitle: "@ryft.___", visible: true, order: 8 },
  { id: "newsletter", name: "Newsletter Signup", title: "Join the crew", subtitle: "First dibs on new drops & 10% off", visible: true, order: 9 },
];

const DEFAULT_PROMO_BANNER: PromoBannerConfig = {
  image: promoCaps,
  eyebrow: "Limited time · Caps week",
  title: "Flat 20% off caps",
  highlightText: "20%",
  subtext: "Snapbacks, dad caps and truckers — prices already slashed, no code needed.",
  buttonText: "Shop caps",
  buttonLink: "/shop/caps",
  bgColor: "#B3232F",
  textColor: "#FFFFFF",
  active: true,
};

export const DEFAULT_MARQUEE_TEXTS: string[] = [
  "Wear the vibe",
  "Belts",
  "Caps",
  "Wallets",
  "Chains",
  "Made for Kerala streets",
  "Courier delivery across India",
];

const DEFAULT_TRUST_ITEMS: TrustItem[] = [
  { id: "t1", icon: "Truck", title: "Free shipping", text: "On orders above ₹999", active: true },
  { id: "t2", icon: "RotateCcw", title: "Easy returns", text: "7-day hassle-free returns", active: true },
  { id: "t3", icon: "ShieldCheck", title: "Secure payment", text: "Cash on delivery available", active: true },
  { id: "t4", icon: "PackageSearch", title: "Order tracking", text: "Check your order status", active: true },
];

const DEFAULT_GALLERY: InstagramItem[] = [
  { id: "g1", image: friends, link: "https://www.instagram.com/ryft.___/" },
  { id: "g2", image: catWallets, link: "https://www.instagram.com/ryft.___/" },
  { id: "g3", image: flatlay, link: "https://www.instagram.com/ryft.___/" },
  { id: "g4", image: catChains, link: "https://www.instagram.com/ryft.___/" },
  { id: "g5", image: promoCaps, link: "https://www.instagram.com/ryft.___/" },
  { id: "g6", image: catCaps, link: "https://www.instagram.com/ryft.___/" },
];

const DEFAULT_COUPONS: Coupon[] = [
  { code: "VIBE10", label: "10% off your order", type: "percent", value: 10, minOrder: 0, active: true },
  { code: "RYFT100", label: "₹100 off on ₹799+", type: "flat", value: 100, minOrder: 799, active: true },
  { code: "FLAT20", label: "20% off for new season", type: "percent", value: 20, minOrder: 1499, active: true },
];

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "Ryft",
  tagline: "Wear the Vibe",
  freeShippingThreshold: 999,
  standardShippingFee: 79,
  expressShippingFee: 149,
  addressLines: [
    "RYFT STORE",
    "Near Axis Bank, New Complex",
    "Graphe Tower, 1st Floor",
    "Thalassery, Kerala 670101",
  ],
  phone: "+91 9207877079",
  whatsapp: "https://wa.me/919207877079",
  email: "",
  instagram: "https://www.instagram.com/ryft.___/",
  facebook: "",
  youtube: "",
  aboutText: "Ryft is Thalassery's independent streetwear accessories boutique, bringing high-quality belts, caps, wallets, and chains built to match the young Kerala vibe.",
  footerAbout: "Ryft is Thalassery's home for streetwear accessories — belts, caps, wallets and chains picked to match your vibe, delivered anywhere in India.",
  copyrightText: "© 2026 Ryft, Thalassery. All rights reserved.",
};

const INITIAL_ORDERS: Order[] = [
  {
    id: "RYFT-25102",
    createdAt: daysAgo(2),
    status: "Shipped",
    history: [
      { status: "Placed", date: daysAgo(2), note: "Order placed via UPI" },
      { status: "Packed", date: daysAgo(1.6), note: "Packed at Thalassery warehouse" },
      { status: "Shipped", date: daysAgo(1), note: "Handed over to Blue Dart Express" },
    ],
    items: [
      { productId: "p10", name: "Chunky Cuban Chain", color: "Silver", size: '20"', qty: 1, price: 999 },
      { productId: "p04", name: "Ryft Classic Snapback", color: "Black", size: "Free Size", qty: 1, price: 799 },
    ],
    subtotal: 1798,
    shipping: 0,
    discount: 0,
    total: 1798,
    address: DEMO_SHIP,
    customerName: "Muhammed Suhail",
    customerPhone: "9876543210",
    email: "suhail@example.com",
    deliveryMethod: "standard",
    payment: "upi",
    courierName: "Blue Dart Express",
    trackingId: "BD872193450IN",
    etaFrom: daysAgo(-1),
    etaTo: daysAgo(-3),
  },
  {
    id: "RYFT-24817",
    createdAt: daysAgo(18),
    status: "Delivered",
    history: [
      { status: "Placed", date: daysAgo(18), note: "Order placed via COD" },
      { status: "Packed", date: daysAgo(17), note: "Packed & verified" },
      { status: "Shipped", date: daysAgo(16), note: "Shipped via Delhivery" },
      { status: "Out for delivery", date: daysAgo(14), note: "Out for delivery in Thalassery" },
      { status: "Delivered", date: daysAgo(13.5), note: "Delivered to customer" },
    ],
    items: [{ productId: "p07", name: "Minimalist Bifold Wallet", color: "Black", qty: 1, price: 899 }],
    subtotal: 899,
    shipping: 79,
    discount: 0,
    total: 978,
    address: DEMO_SHIP,
    customerName: "Arjun Ramesh",
    customerPhone: "9447123987",
    email: "arjun.r@example.com",
    deliveryMethod: "standard",
    payment: "cod",
    courierName: "Delhivery Surface",
    trackingId: "DL9847123908IN",
    etaFrom: daysAgo(15),
    etaTo: daysAgo(13),
  },
];

export type ExtendedProduct = Product & { stock: number; isPublished: boolean };

type ShopState = {
  hydrated: boolean;
  catalogReady: boolean;
  accountReady: boolean;
  cart: CartItem[];
  favorites: string[];
  user: User | null;
  userRoles: Record<string, UserRole>;
  addresses: Address[];
  orders: Order[];
  cartOpen: boolean;
  searchOpen: boolean;

  // Admin configurable content
  announcement: { enabled: boolean; text: string; link?: string };
  heroSlides: HeroSlide[];
  categoryTiles: CategoryTile[];
  homepageSections: HomepageSection[];
  promoBanner: PromoBannerConfig;
  trustStrip: TrustItem[];
  marqueeTexts: string[];
  instagramGallery: InstagramItem[];
  instagramHandle: string;
  newArrivalsMode: "auto" | "manual";
  newArrivalIds: string[];
  bestSellersMode: "auto" | "manual";
  bestSellerIds: string[];
  products: ExtendedProduct[];
  coupons: Coupon[];
  storeSettings: StoreSettings;
  adminAuth: AdminAuth;

  // Actions - Storefront
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  addToCart: (productId: string, opts?: { color?: string; size?: string; qty?: number; silent?: boolean }) => void;
  updateQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  moveToCart: (productId: string) => void;
  login: (user: User) => void;
  logout: () => void;
  updateUser: (patch: Partial<User>) => Promise<void>;
  saveAddress: (a: Omit<Address, "id"> & { id?: string }) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  placeOrder: (o: Omit<Order, "id" | "createdAt" | "status" | "history">) => Order;

  // Actions - Admin
  updateAnnouncement: (patch: { enabled?: boolean; text?: string; link?: string }) => void;
  updateHeroSlides: (slides: HeroSlide[]) => void;
  addHeroSlide: (slide: Omit<HeroSlide, "id">) => void;
  deleteHeroSlide: (id: string) => void;
  updateCategoryTiles: (tiles: CategoryTile[]) => void;
  addCategoryTile: (tile: Omit<CategoryTile, "id">) => void;
  deleteCategoryTile: (id: string) => void;
  updateHomepageSections: (sections: HomepageSection[]) => void;
  updatePromoBanner: (patch: Partial<PromoBannerConfig>) => void;
  updateTrustStrip: (items: TrustItem[]) => void;
  updateMarqueeTexts: (texts: string[]) => void;
  updateInstagramGallery: (items: InstagramItem[], handle?: string) => void;
  setCurationMode: (type: "newArrivals" | "bestSellers", mode: "auto" | "manual", ids?: string[]) => void;
  
  // Product & Category Management
  addProduct: (product: Omit<ExtendedProduct, "id"> & { id?: string }) => void;
  updateProduct: (id: string, patch: Partial<ExtendedProduct>) => void;
  deleteProduct: (id: string) => void;

  // Order Management
  updateOrderStatus: (orderId: string, status: OrderStatus, courier?: string, trackingId?: string, note?: string) => void;

  // Coupons & Settings
  addCoupon: (c: Coupon) => void;
  updateCoupon: (code: string, patch: Partial<Coupon>) => void;
  deleteCoupon: (code: string) => void;
  updateStoreSettings: (patch: Partial<StoreSettings>) => void;
  updateAdminCredentials: (data: { name?: string; email?: string; phone?: string; password?: string }) => void;
  resetToDefaults: () => void;
};

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      catalogReady: false,
      accountReady: false,
      cart: [],
      favorites: [],
      user: null,
      userRoles: {
        "admin@ryft.in": "admin",
        "suhail@example.com": "customer",
      },
      addresses: [],
      orders: [],
      cartOpen: false,
      searchOpen: false,

      announcement: {
        enabled: true,
        text: "Free shipping across India on orders above ₹999 | Wear the Vibe",
        link: "/shop",
      },
      heroSlides: DEFAULT_HERO_SLIDES,
      categoryTiles: DEFAULT_CATEGORY_TILES,
      homepageSections: DEFAULT_SECTIONS,
      promoBanner: DEFAULT_PROMO_BANNER,
      trustStrip: DEFAULT_TRUST_ITEMS,
      marqueeTexts: DEFAULT_MARQUEE_TEXTS,
      instagramGallery: DEFAULT_GALLERY,
      instagramHandle: "@ryft.___",
      newArrivalsMode: "auto",
      newArrivalIds: [],
      bestSellersMode: "auto",
      bestSellerIds: [],
      products: DEFAULT_STORE_PRODUCTS,
      coupons: DEFAULT_COUPONS,
      storeSettings: DEFAULT_SETTINGS,
      adminAuth: DEFAULT_ADMIN_AUTH,

      setCartOpen: (cartOpen) => set({ cartOpen }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),

      addToCart: (productId, opts = {}) => {
        const product = get().products.find((p) => p.id === productId);
        if (!product) return;
        if (product.stock < 1 || !product.isPublished) { toast.error("This product is unavailable"); return; }
        const color = opts.color ?? product.colors[0]?.name;
        if (!color) return;
        const size = opts.size ?? product.sizes?.[0];
        const qty = Math.max(1, Math.min(10, opts.qty ?? 1));
        const key = [productId, color, size ?? ""].join("|");
        const cart = [...get().cart];
        const existing = cart.find((c) => c.key === key);
        if (existing) existing.qty = Math.min(10, existing.qty + qty);
        else cart.push({ key, productId, color, size, qty });
        set({ cart: cart.map((c) => ({ ...c })), cartOpen: !opts.silent });
        toast.success("Added to cart", { description: `${product.name} · ${color}${size ? ` · ${size}` : ""}` });
      },

      updateQty: (key, qty) =>
        set({
          cart: get()
            .cart.map((c) => (c.key === key ? { ...c, qty: Math.max(1, Math.min(10, qty)) } : c)),
        }),

      removeFromCart: (key) => set({ cart: get().cart.filter((c) => c.key !== key) }),
      clearCart: () => set({ cart: [] }),

      toggleFavorite: (productId) => {
        const favs = get().favorites;
        const product = get().products.find((p) => p.id === productId) || DEFAULT_PRODUCTS.find((p) => p.id === productId);
        if (favs.includes(productId)) {
          set({ favorites: favs.filter((f) => f !== productId) });
          toast("Removed from favorites", { description: product?.name });
        } else {
          set({ favorites: [productId, ...favs] });
          toast.success("Added to favorites", { description: product?.name });
        }
        const user = get().user;
        if (user) void saveCustomerFavorites(user.id, get().favorites).catch(() => { set({ favorites: favs }); toast.error("Could not save favorites. Please try again."); });
      },

      moveToCart: (productId) => {
        set({ favorites: get().favorites.filter((f) => f !== productId) });
        const user = get().user;
        if (user) void saveCustomerFavorites(user.id, get().favorites).catch(() => toast.error("Could not update your saved favorites."));
        get().addToCart(productId);
      },

      login: (user) => set({ user: { ...user, role: "customer" } }),

      logout: () => {
        void supabase.auth.signOut().then(({ error }) => {
          if (error) { toast.error(error.message); return; }
          set({ user: null, addresses: [], orders: [], favorites: [] });
          toast("You have been logged out");
        });
      },

      updateUser: async (patch) => {
        const user = get().user;
        if (!user) throw new Error("Sign in to edit your profile");
        await saveCustomerProfile(user.id, patch);
        set({ user: { ...user, name: patch.name ?? user.name, phone: patch.phone ?? user.phone } });
      },

      saveAddress: async (address) => {
        const user = get().user;
        if (!user) throw new Error("Sign in to save an address");
        const saved = await saveCustomerAddress(user.id, address);
        set({ addresses: [saved, ...get().addresses.filter(a => a.id !== saved.id)] });
      },

      deleteAddress: async (id) => {
        await deleteCustomerAddress(id);
        set({ addresses: get().addresses.filter(a => a.id !== id) });
      },

      placeOrder: (o) => {
        const now = new Date().toISOString();
        const randomNum = Math.floor(26000 + Math.random() * 9000);
        const order: Order = {
          ...o,
          id: `RYFT-${randomNum}`,
          createdAt: now,
          status: "Placed",
          history: [{ status: "Placed", date: now, note: "Order placed successfully" }],
        };
        set({ orders: [order, ...get().orders], cart: [] });
        return order;
      },

      // Admin actions
      updateAnnouncement: (patch) =>
        set((state) => ({ announcement: { ...state.announcement, ...patch } })),

      updateHeroSlides: (heroSlides) => set({ heroSlides }),

      addHeroSlide: (slide) =>
        set((state) => ({
          heroSlides: [...state.heroSlides, { ...slide, id: `hero-${Date.now()}` }],
        })),

      deleteHeroSlide: (id) =>
        set((state) => ({ heroSlides: state.heroSlides.filter((s) => s.id !== id) })),

      updateCategoryTiles: (categoryTiles) => set({ categoryTiles }),

      addCategoryTile: (tile) =>
        set((state) => ({
          categoryTiles: [...state.categoryTiles, { ...tile, id: `cat-${Date.now()}` }],
        })),

      deleteCategoryTile: (id) =>
        set((state) => ({ categoryTiles: state.categoryTiles.filter((c) => c.id !== id) })),

      updateHomepageSections: (homepageSections) => set({ homepageSections }),

      updatePromoBanner: (patch) =>
        set((state) => ({ promoBanner: { ...state.promoBanner, ...patch } })),

      updateTrustStrip: (trustStrip) => set({ trustStrip }),
      updateMarqueeTexts: (marqueeTexts) => set({ marqueeTexts }),

      updateInstagramGallery: (instagramGallery, handle) =>
        set((state) => ({
          instagramGallery,
          instagramHandle: handle ?? state.instagramHandle,
        })),

      setCurationMode: (type, mode, ids) =>
        set((state) => {
          if (type === "newArrivals") {
            return { newArrivalsMode: mode, newArrivalIds: ids ?? state.newArrivalIds };
          }
          return { bestSellersMode: mode, bestSellerIds: ids ?? state.bestSellerIds };
        }),

      addProduct: (p) =>
        set((state) => ({
          products: [
            {
              ...p,
              id: p.id || `p${Date.now().toString().slice(-4)}`,
              stock: p.stock ?? 20,
              isPublished: p.isPublished ?? true,
            },
            ...state.products,
          ],
        })),

      updateProduct: (id, patch) =>
        set((state) => ({
          products: state.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),

      deleteProduct: (id) =>
        set((state) => ({ products: state.products.filter((p) => p.id !== id) })),

      updateOrderStatus: (orderId, status, courier, trackingId, note) =>
        set((state) => ({
          orders: state.orders.map((o) => {
            if (o.id !== orderId) return o;
            const now = new Date().toISOString();
            const updatedHistory = [...o.history, { status, date: now, note: note || `Status changed to ${status}` }];
            return {
              ...o,
              status,
              courierName: courier ?? o.courierName,
              trackingId: trackingId ?? o.trackingId,
              history: updatedHistory,
            };
          }),
        })),

      addCoupon: (coupon) =>
        set((state) => ({ coupons: [coupon, ...state.coupons.filter((c) => c.code !== coupon.code)] })),

      updateCoupon: (code, patch) =>
        set((state) => ({
          coupons: state.coupons.map((c) => (c.code === code ? { ...c, ...patch } : c)),
        })),

      deleteCoupon: (code) =>
        set((state) => ({ coupons: state.coupons.filter((c) => c.code !== code) })),

      updateStoreSettings: (patch) =>
        set((state) => ({ storeSettings: { ...state.storeSettings, ...patch } })),

      updateAdminCredentials: (data) =>
        set((state) => {
          const base = state.adminAuth || DEFAULT_ADMIN_AUTH;
          const updated: AdminAuth = {
            name: data.name ?? base.name,
            email: data.email ?? base.email,
            phone: data.phone ?? base.phone,
            password: data.password ?? base.password,
          };
          const newRoles = { ...state.userRoles };
          if (data.email) {
            newRoles[data.email.toLowerCase()] = "admin";
          }
          let updatedUser = state.user;
          if (updatedUser?.role === "admin") {
            updatedUser = {
              ...updatedUser,
              name: updated.name,
              email: updated.email,
              phone: updated.phone,
            };
          }
          return {
            adminAuth: updated,
            userRoles: newRoles,
            user: updatedUser,
          };
        }),

      resetToDefaults: () =>
        set({
          announcement: {
            enabled: true,
            text: "Free shipping across India on orders above ₹999 | Wear the Vibe",
            link: "/shop",
          },
          heroSlides: DEFAULT_HERO_SLIDES,
          categoryTiles: DEFAULT_CATEGORY_TILES,
          homepageSections: DEFAULT_SECTIONS,
          promoBanner: DEFAULT_PROMO_BANNER,
          trustStrip: DEFAULT_TRUST_ITEMS,
          marqueeTexts: DEFAULT_MARQUEE_TEXTS,
          instagramGallery: DEFAULT_GALLERY,
          instagramHandle: "@ryft.___",
          newArrivalsMode: "auto",
          newArrivalIds: [],
          bestSellersMode: "auto",
          bestSellerIds: [],
          products: DEFAULT_STORE_PRODUCTS,
          coupons: DEFAULT_COUPONS,
          storeSettings: DEFAULT_SETTINGS,
          adminAuth: DEFAULT_ADMIN_AUTH,

        }),
    }),
    {
      name: "ryft-store-v2",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      merge: (persisted, current) => {
        // Nothing stored yet (first visit, or the admin preview frame): start from the defaults.
        const old = (persisted ?? {}) as Partial<ShopState>;
        const { user: _user, userRoles: _roles, addresses: _addresses, orders: _orders, adminAuth: _auth, ...safe } = old;
        return {
          ...current,
          ...safe,
          instagramHandle: "@ryft.___",
          instagramGallery: (safe.instagramGallery ?? current.instagramGallery).map((item) => ({ ...item, link: DEFAULT_SETTINGS.instagram })),
          storeSettings: {
            ...current.storeSettings,
            ...safe.storeSettings,
            addressLines: DEFAULT_SETTINGS.addressLines,
            phone: DEFAULT_SETTINGS.phone,
            whatsapp: DEFAULT_SETTINGS.whatsapp,
            email: DEFAULT_SETTINGS.email,
            instagram: DEFAULT_SETTINGS.instagram,
            facebook: DEFAULT_SETTINGS.facebook,
            youtube: DEFAULT_SETTINGS.youtube,
          },
          user: null, addresses: [], orders: [], accountReady: false,
        };
      },
      partialize: (s) => ({
        cart: s.cart,
        favorites: s.favorites,

        announcement: s.announcement,
        heroSlides: s.heroSlides,
        categoryTiles: s.categoryTiles,
        homepageSections: s.homepageSections,
        promoBanner: s.promoBanner,
        trustStrip: s.trustStrip,
        marqueeTexts: s.marqueeTexts,
        instagramGallery: s.instagramGallery,
        instagramHandle: s.instagramHandle,
        newArrivalsMode: s.newArrivalsMode,
        newArrivalIds: s.newArrivalIds,
        bestSellersMode: s.bestSellersMode,
        bestSellerIds: s.bestSellerIds,
        products: s.products,
        coupons: s.coupons,
        storeSettings: s.storeSettings,

      }),
    },
  ),
);

export type CartLine = CartItem & { product: Product; lineTotal: number };

export function cartLines(cart: CartItem[], storeProducts?: Product[]): CartLine[] {
  const currentProducts = storeProducts && storeProducts.length > 0 ? storeProducts : DEFAULT_PRODUCTS;
  return cart
    .map((c) => {
      const product = currentProducts.find((p) => p.id === c.productId) || DEFAULT_PRODUCTS.find((p) => p.id === c.productId);
      return product ? { ...c, product, lineTotal: product.price * c.qty } : null;
    })
    .filter((x): x is CartLine => x !== null);
}

export const cartSubtotal = (cart: CartItem[], storeProducts?: Product[]) =>
  cartLines(cart, storeProducts).reduce((s, l) => s + l.lineTotal, 0);

export const cartCount = (cart: CartItem[]) => cart.reduce((s, c) => s + c.qty, 0);
