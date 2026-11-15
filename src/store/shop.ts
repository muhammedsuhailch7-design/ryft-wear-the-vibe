import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { toast } from "sonner";

import { getProductById, PRODUCTS } from "@/data/products";
import type { DeliveryMethod } from "@/lib/pricing";

export type CartItem = { key: string; productId: string; color: string; size?: string; qty: number };

export type User = { name: string; email: string; phone: string; avatar?: string };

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

export const ORDER_STEPS = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered"] as const;
export type OrderStatus = (typeof ORDER_STEPS)[number];

export type PaymentMethod = "upi" | "card" | "netbanking" | "cod";

export type OrderItem = { productId: string; name: string; color: string; size?: string; qty: number; price: number };

export type Order = {
  id: string;
  createdAt: string;
  status: OrderStatus;
  history: { status: OrderStatus; date: string }[];
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  address: Omit<Address, "id" | "label">;
  email: string;
  deliveryMethod: DeliveryMethod;
  payment: PaymentMethod;
  etaFrom: string;
  etaTo: string;
};

const p = (id: string) => getProductById(id)!;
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

const MOCK_ORDERS: Order[] = [
  {
    id: "RYFT-25102",
    createdAt: daysAgo(2),
    status: "Shipped",
    history: [
      { status: "Placed", date: daysAgo(2) },
      { status: "Packed", date: daysAgo(1.6) },
      { status: "Shipped", date: daysAgo(1) },
    ],
    items: [
      { productId: "p10", name: p("p10").name, color: "Silver", size: '20"', qty: 1, price: p("p10").price },
      { productId: "p04", name: p("p04").name, color: "Black", size: "Free Size", qty: 1, price: p("p04").price },
    ],
    subtotal: p("p10").price + p("p04").price,
    shipping: 0,
    discount: 0,
    total: p("p10").price + p("p04").price,
    address: DEMO_SHIP,
    email: "you@example.com",
    deliveryMethod: "standard",
    payment: "upi",
    etaFrom: daysAgo(-1),
    etaTo: daysAgo(-3),
  },
  {
    id: "RYFT-24817",
    createdAt: daysAgo(18),
    status: "Delivered",
    history: ORDER_STEPS.map((s, i) => ({ status: s, date: daysAgo(18 - i * 1.2) })),
    items: [{ productId: "p07", name: p("p07").name, color: "Black", qty: 1, price: p("p07").price }],
    subtotal: p("p07").price,
    shipping: 0,
    discount: 0,
    total: p("p07").price,
    address: DEMO_SHIP,
    email: "you@example.com",
    deliveryMethod: "express",
    payment: "cod",
    etaFrom: daysAgo(15),
    etaTo: daysAgo(13),
  },
];

type ShopState = {
  hydrated: boolean;
  cart: CartItem[];
  favorites: string[];
  user: User | null;
  addresses: Address[];
  orders: Order[];
  cartOpen: boolean;
  searchOpen: boolean;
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
  updateUser: (patch: Partial<User>) => void;
  saveAddress: (a: Omit<Address, "id"> & { id?: string }) => void;
  deleteAddress: (id: string) => void;
  placeOrder: (o: Omit<Order, "id" | "createdAt" | "status" | "history">) => Order;
};

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      cart: [],
      favorites: [],
      user: null,
      addresses: [DEMO_ADDRESS],
      orders: MOCK_ORDERS,
      cartOpen: false,
      searchOpen: false,
      setCartOpen: (cartOpen) => set({ cartOpen }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      addToCart: (productId, opts = {}) => {
        const product = getProductById(productId);
        if (!product) return;
        const color = opts.color ?? product.colors[0].name;
        const size = opts.size ?? product.sizes?.[0];
        const qty = opts.qty ?? 1;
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
        const product = getProductById(productId);
        if (favs.includes(productId)) {
          set({ favorites: favs.filter((f) => f !== productId) });
          toast("Removed from favorites", { description: product?.name });
        } else {
          set({ favorites: [productId, ...favs] });
          toast.success("Added to favorites", { description: product?.name });
        }
      },
      moveToCart: (productId) => {
        set({ favorites: get().favorites.filter((f) => f !== productId) });
        get().addToCart(productId);
      },
      login: (user) => {
        set({ user });
        toast.success(`Welcome, ${user.name.split(" ")[0]}!`);
      },
      logout: () => {
        set({ user: null });
        toast("You've been logged out");
      },
      updateUser: (patch) => {
        const u = get().user;
        if (u) set({ user: { ...u, ...patch } });
      },
      saveAddress: (a) => {
        const list = get().addresses;
        if (a.id && list.some((x) => x.id === a.id)) {
          set({ addresses: list.map((x) => (x.id === a.id ? ({ ...x, ...a } as Address) : x)) });
        } else {
          set({ addresses: [...list, { ...a, id: `addr-${Date.now()}` } as Address] });
        }
      },
      deleteAddress: (id) => set({ addresses: get().addresses.filter((a) => a.id !== id) }),
      placeOrder: (o) => {
        const now = new Date().toISOString();
        const order: Order = {
          ...o,
          id: `RYFT-${Math.floor(26000 + Math.random() * 9000)}`,
          createdAt: now,
          status: "Placed",
          history: [{ status: "Placed", date: now }],
        };
        set({ orders: [order, ...get().orders], cart: [] });
        return order;
      },
    }),
    {
      name: "ryft-store",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({
        cart: s.cart,
        favorites: s.favorites,
        user: s.user,
        addresses: s.addresses,
        orders: s.orders,
      }),
    },
  ),
);

export type CartLine = CartItem & { product: (typeof PRODUCTS)[number]; lineTotal: number };

export function cartLines(cart: CartItem[]): CartLine[] {
  return cart
    .map((c) => {
      const product = getProductById(c.productId);
      return product ? { ...c, product, lineTotal: product.price * c.qty } : null;
    })
    .filter((x): x is CartLine => x !== null);
}

export const cartSubtotal = (cart: CartItem[]) => cartLines(cart).reduce((s, l) => s + l.lineTotal, 0);
export const cartCount = (cart: CartItem[]) => cart.reduce((s, c) => s + c.qty, 0);
