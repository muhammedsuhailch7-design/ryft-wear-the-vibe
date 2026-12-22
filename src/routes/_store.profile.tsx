import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit2,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShieldAlert,
  Trash2,
  Truck,
  User as UserIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ReviewDialog } from "@/components/product/ReviewDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  useShop,
  ORDER_STEPS,
  type Address,
  type Order,
  type OrderStatus,
} from "@/store/shop";
import { formatINR, formatDate } from "@/lib/pricing";
import { safeImageUrl } from "@/lib/placeholder";
import { deliveryAddressSchema } from "@/lib/checkout-validation";

export const Route = createFileRoute("/_store/profile")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My Account & Orders — RYFT" },
      { name: "description", content: "Manage your profile, view orders, and track shipments at Ryft." },
      { property: "og:title", content: "My Account & Orders \u2014 RYFT" },
      { property: "og:description", content: "Manage your profile, view orders, and track shipments at Ryft." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const user = useShop((s) => s.user);
  const ready = useShop((s) => s.accountReady);
  const logout = useShop((s) => s.logout);
  const updateUser = useShop((s) => s.updateUser);
  const orders = useShop((s) => s.orders);
  const addresses = useShop((s) => s.addresses);
  const saveAddress = useShop((s) => s.saveAddress);
  const deleteAddress = useShop((s) => s.deleteAddress);

  const [activeTab, setActiveTab] = useState<string>("orders");
  const [reviewing, setReviewing] = useState<{ id: string; name: string } | null>(null);

  // Edit Profile Modal
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profName, setProfName] = useState(user?.name || "Not provided");
  const [profEmail, setProfEmail] = useState(user?.email || "");
  const [profPhone, setProfPhone] = useState(user?.phone || "Not provided");

  // Address Modal
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrName, setAddrName] = useState("");
  const [addrPhone, setAddrPhone] = useState("");
  const [addrPincode, setAddrPincode] = useState("");
  const [addrText, setAddrText] = useState("");
  const [addrCity, setAddrCity] = useState("Thalassery");
  const [addrState, setAddrState] = useState("Kerala");
  const [addrLandmark, setAddrLandmark] = useState("");

  // Tracking Modal
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateUser({ name: profName, phone: profPhone });
      setEditProfileOpen(false);
      toast.success("Profile updated successfully");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save profile"); }
  };

  const handleOpenAddAddress = () => {
    setEditingAddrId(null);
    setAddrLabel("Home");
    setAddrName(user?.name || "");
    setAddrPhone(user?.phone || "");
    setAddrPincode("670101");
    setAddrText("");
    setAddrCity("Thalassery");
    setAddrState("Kerala");
    setAddrLandmark("");
    setAddressModalOpen(true);
  };

  const handleOpenEditAddress = (a: Address) => {
    setEditingAddrId(a.id);
    setAddrLabel(a.label);
    setAddrName(a.name);
    setAddrPhone(a.phone);
    setAddrPincode(a.pincode);
    setAddrText(a.address);
    setAddrCity(a.city);
    setAddrState(a.state);
    setAddrLandmark(a.landmark || "");
    setAddressModalOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = deliveryAddressSchema.safeParse({ name: addrName, phone: addrPhone, pincode: addrPincode, address: addrText, city: addrCity, state: addrState, landmark: addrLandmark });
    if (!valid.success) { toast.error(valid.error.issues[0]?.message || "Check your address"); return; }
    try {
    await saveAddress({
      ...(editingAddrId ? { id: editingAddrId } : {}),
      label: addrLabel,
      name: addrName,
      phone: addrPhone,
      pincode: addrPincode,
      address: addrText,
      city: addrCity,
      state: addrState,
      landmark: addrLandmark,
    });
    setAddressModalOpen(false);
    toast.success(editingAddrId ? "Address updated" : "New address saved");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save address"); }
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case "Delivered":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "Out for delivery":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Shipped":
        return "bg-indigo-100 text-indigo-800 border-indigo-200";
      case "Packed":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "Placed":
        return "bg-secondary/10 text-secondary border-secondary/20";
      case "Cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-surface text-foreground";
    }
  };

  if (!ready) return <div className="container-page py-16" role="status">Loading your account…</div>;
  if (!user) return <div className="container-page py-16 text-center"><UserIcon className="mx-auto size-12 text-secondary" /><h1 className="mt-4 font-display-italic text-3xl text-secondary">Your RYFT account</h1><Button asChild className="mt-6"><Link to="/login">Sign in to view your account</Link></Button></div>;

  return (
    <div className="container-page py-6 md:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="size-3" />
        <span className="text-foreground">Account</span>
      </nav>

      {/* Account Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-4">
          <div className="grid size-16 place-items-center rounded-full bg-secondary text-2xl font-bold text-highlight">
            {user?.name ? user.name.charAt(0).toUpperCase() : "R"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
                {user?.name || "Guest Customer"}
              </h1>
              {user?.role === "admin" && (
                <Link
                  to="/admin"
                  className="rounded bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-highlight hover:bg-secondary/90 flex items-center gap-1"
                >
                  <ShieldAlert className="size-3" /> Store Admin
                </Link>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {user?.email || ""} · {user?.phone || "Not provided"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!user ? (
            <Button asChild size="sm">
              <Link to="/login">Log in / Sign up</Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logout();
                navigate({ to: "/" });
              }}
              className="text-xs text-destructive hover:bg-destructive/10"
            >
              <LogOut className="size-3.5" /> Log out
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-8 flex h-auto w-full flex-wrap justify-start gap-1 bg-surface lg:w-fit">
          <TabsTrigger value="orders" className="text-xs font-semibold">
            <Package className="size-3.5" /> My Orders ({orders.length})
          </TabsTrigger>
          <TabsTrigger value="profile" className="text-xs font-semibold">
            <UserIcon className="size-3.5" /> My Profile
          </TabsTrigger>
          <TabsTrigger value="addresses" className="text-xs font-semibold">
            <MapPin className="size-3.5" /> Saved Addresses ({addresses.length})
          </TabsTrigger>
          <TabsTrigger value="favs" className="text-xs font-semibold">
            <Heart className="size-3.5" /> Favorites
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Orders */}
        <TabsContent value="orders" className="space-y-4">
          {orders.length === 0 ? (
            <div className="py-12 text-center border rounded-sm bg-surface">
              <Package className="mx-auto size-12 text-muted-foreground" />
              <h2 className="mt-4 font-display-italic text-2xl text-secondary">No orders yet</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Your past orders and deliveries will appear here.
              </p>
              <Button asChild size="sm" className="mt-5">
                <Link to="/shop">Shop Now</Link>
              </Button>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="rounded-sm border bg-card p-5 shadow-sm transition-all hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                  <div>
                    <span className="font-mono text-xs font-bold text-foreground">
                      #{order.id}
                    </span>
                    <span className="text-xs text-muted-foreground ml-2">
                      Placed on {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${getStatusColor(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                    {order.payment === 'razorpay' && order.paymentStatus !== 'paid' ? <Button asChild size="sm" variant="secondary" className="text-xs h-7"><Link to="/order-confirmation/$orderId" params={{ orderId: order.id }}>Complete payment</Link></Button> : <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setTrackingOrder(order)}
                      className="text-xs h-7"
                    >
                      <Truck className="size-3.5" /> Track order
                    </Button>}
                  </div>
                </div>

                <div className="divide-y py-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-start justify-between gap-3 py-2 text-xs">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="font-semibold text-secondary">{item.qty}×</span>
                        <span className="font-medium">{item.name}</span>
                        <span className="text-muted-foreground">
                          ({item.color}{item.size ? ` / ${item.size}` : ""})
                        </span>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-bold tabular-nums">
                          {formatINR(item.price * item.qty)}
                        </span>
                        {order.status === "Delivered" && (
                          <Button type="button" variant="outline" size="sm" className="h-6 px-2 text-[11px]" onClick={() => setReviewing({ id: item.productId, name: item.name })}>
                            Review
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
                  <div className="text-muted-foreground">
                    Shipped to: <strong>{order.address.name}</strong>, {order.address.city}
                    {order.trackingId && (
                      <span className="ml-2 font-mono text-foreground font-semibold">
                        · {order.courierName}: {order.trackingId}
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground">Total: </span>
                    <span className="font-bold text-sm text-primary tabular-nums">
                      {formatINR(order.total)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </TabsContent>

        {/* Tab 2: Profile Details */}
        <TabsContent value="profile">
          <div className="max-w-xl rounded-sm border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between border-b pb-4 mb-5">
              <h2 className="font-display-italic text-2xl text-secondary">Personal Information</h2>
              <Button size="sm" variant="outline" onClick={() => { setProfName(user.name); setProfEmail(user.email); setProfPhone(user.phone); setEditProfileOpen(true); }}>
                <Edit2 className="size-3.5" /> Edit Profile
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <p className="eyebrow text-xs text-muted-foreground">Full Name</p>
                <p className="font-semibold text-foreground mt-0.5">{user?.name || "Not provided"}</p>
              </div>
              <div>
                <p className="eyebrow text-xs text-muted-foreground">Email Address</p>
                <p className="font-semibold text-foreground mt-0.5">{user?.email || ""}</p>
              </div>
              <div>
                <p className="eyebrow text-xs text-muted-foreground">Phone Number</p>
                <p className="font-semibold text-foreground mt-0.5">{user?.phone || "Not provided"}</p>
              </div>
              <div>
                <p className="eyebrow text-xs text-muted-foreground">Account Type</p>
                <p className="font-semibold text-foreground mt-0.5 uppercase tracking-wider text-xs">
                  {user?.role === "admin" ? "Store Administrator" : "Customer Account"}
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Saved Addresses */}
        <TabsContent value="addresses" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-display-italic text-2xl text-secondary">Saved Shipping Addresses</h2>
            <Button size="sm" onClick={handleOpenAddAddress}>
              <Plus className="size-3.5" /> Add New Address
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {addresses.map((a) => (
              <div key={a.id} className="relative rounded-sm border bg-card p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="rounded bg-secondary/10 px-2 py-0.5 font-bold uppercase text-[10px] text-secondary">
                      {a.label}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditAddress(a)}
                        className="text-muted-foreground hover:text-foreground p-1"
                        aria-label="Edit address"
                      >
                        <Edit2 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteAddress(a.id).catch(() => toast.error("Could not delete address"))}
                        className="text-muted-foreground hover:text-destructive p-1"
                        aria-label="Delete address"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="font-bold text-sm text-foreground">{a.name}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {a.address}
                    {a.landmark && <span className="block italic">Near {a.landmark}</span>}
                    <span className="block font-medium text-foreground">
                      {a.city}, {a.state} – {a.pincode}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">Phone: {a.phone}</p>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Tab 4: Favorites shortcut */}
        <TabsContent value="favs">
          <div className="rounded-sm border bg-card p-6 text-center">
            <Heart className="mx-auto size-12 text-primary" />
            <h2 className="mt-3 font-display-italic text-2xl text-secondary">Wishlist & Saved Items</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Review and manage all your saved fashion accessories.
            </p>
            <Button asChild size="sm" className="mt-4">
              <Link to="/favorites">Open My Favorites</Link>
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {/* Tracking Modal with step-by-step timeline */}
      {trackingOrder && (
        <Dialog open={!!trackingOrder} onOpenChange={(open) => !open && setTrackingOrder(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-display-italic text-2xl text-secondary">
                Order Tracking · #{trackingOrder.id}
              </DialogTitle>
            </DialogHeader>

            <div className="mt-3 space-y-4">
              <div className="rounded bg-surface p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Courier:</span>
                  <strong className="text-foreground">{trackingOrder.courierName || "Not assigned yet"}</strong>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Tracking ID:</span>
                  <strong className="font-mono text-foreground">{trackingOrder.trackingId || "Available after dispatch"}</strong>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Estimated Delivery:</span>
                  <strong className="text-foreground">{formatDate(trackingOrder.etaFrom)} – {formatDate(trackingOrder.etaTo)}</strong>
                </div>
              </div>

              {/* Visual Step-by-Step Timeline */}
              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                {ORDER_STEPS.filter((s) => s !== "Cancelled").map((step, idx) => {
                  const stepIndex = ORDER_STEPS.findIndex((status) => status === trackingOrder.status);
                  const thisIndex = ORDER_STEPS.indexOf(step);
                  const isDone = thisIndex <= stepIndex && trackingOrder.status !== "Cancelled";
                  const isCurrent = thisIndex === stepIndex;
                  const historyEntry = trackingOrder.history.find((h) => h.status === step);

                  return (
                    <div key={step} className="relative">
                      <span
                        className={`absolute -left-6 top-0.5 grid size-5 place-items-center rounded-full text-[10px] ${
                          isDone
                            ? "bg-primary text-primary-foreground ring-4 ring-background"
                            : "bg-surface border text-muted-foreground"
                        }`}
                      >
                        {isDone ? <CheckCircle2 className="size-3.5" /> : idx + 1}
                      </span>
                      <div className="pl-2">
                        <p className={`text-xs font-bold uppercase tracking-wider ${isCurrent ? "text-primary" : isDone ? "text-foreground" : "text-muted-foreground"}`}>
                          {step}
                        </p>
                        {historyEntry && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {formatDate(historyEntry.date)} · {historyEntry.note || "Completed"}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Profile Dialog */}
      <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display-italic text-2xl text-secondary">
              Edit Profile
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
            <div>
              <Label htmlFor="prof-name" className="text-xs font-semibold">Full Name</Label>
              <Input id="prof-name" required value={profName} onChange={(e) => setProfName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="prof-email" className="text-xs font-semibold">Email Address</Label>
              <Input id="prof-email" type="email" required value={profEmail} readOnly className="mt-1" />
            </div>
            <div>
              <Label htmlFor="prof-phone" className="text-xs font-semibold">Phone Number</Label>
              <Input id="prof-phone" required value={profPhone} onChange={(e) => setProfPhone(e.target.value)} className="mt-1" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditProfileOpen(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Address Dialog */}
      <Dialog open={addressModalOpen} onOpenChange={setAddressModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display-italic text-2xl text-secondary">
              {editingAddrId ? "Edit Address" : "Add New Address"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveAddress} className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="addr-label" className="text-xs font-semibold">Label</Label>
                <Input id="addr-label" placeholder="Home, Work..." value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} className="mt-1 h-9" />
              </div>
              <div>
                <Label htmlFor="addr-pincode" className="text-xs font-semibold">Pincode</Label>
                <Input id="addr-pincode" required value={addrPincode} onChange={(e) => setAddrPincode(e.target.value)} maxLength={6} className="mt-1 h-9" />
              </div>
            </div>
            <div>
              <Label htmlFor="addr-name" className="text-xs font-semibold">Full Name</Label>
              <Input id="addr-name" required value={addrName} onChange={(e) => setAddrName(e.target.value)} className="mt-1 h-9" />
            </div>
            <div>
              <Label htmlFor="addr-phone" className="text-xs font-semibold">Phone Number</Label>
              <Input id="addr-phone" required value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} className="mt-1 h-9" />
            </div>
            <div>
              <Label htmlFor="addr-text" className="text-xs font-semibold">Address / Street</Label>
              <Input id="addr-text" required value={addrText} onChange={(e) => setAddrText(e.target.value)} className="mt-1 h-9" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="addr-city" className="text-xs font-semibold">City</Label>
                <Input id="addr-city" required value={addrCity} onChange={(e) => setAddrCity(e.target.value)} className="mt-1 h-9" />
              </div>
              <div>
                <Label htmlFor="addr-state" className="text-xs font-semibold">State</Label>
                <Input id="addr-state" required value={addrState} onChange={(e) => setAddrState(e.target.value)} className="mt-1 h-9" />
              </div>
            </div>
            <div>
              <Label htmlFor="addr-landmark" className="text-xs font-semibold">Landmark (Optional)</Label>
              <Input id="addr-landmark" value={addrLandmark} onChange={(e) => setAddrLandmark(e.target.value)} className="mt-1 h-9" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddressModalOpen(false)}>Cancel</Button>
              <Button type="submit">{editingAddrId ? "Update Address" : "Save Address"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <ReviewDialog product={reviewing} onClose={() => setReviewing(null)} />
    </div>
  );
}
