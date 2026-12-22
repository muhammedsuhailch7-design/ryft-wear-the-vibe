import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, Lock, RefreshCw, RotateCcw, Save, Settings, ShieldAlert, ShieldCheck, Truck, UserCheck } from "lucide-react";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { updateAdminCredentialsFn } from "@/lib/admin-access.functions";
import { DEFAULT_ADMIN_AUTH, useShop, type StoreSettings } from "@/store/shop";
import { syncStoreSettings } from "@/lib/admin-sync";
import { validateShippingRules } from "@/lib/pricing";
import { publishShippingRules } from "@/lib/shipping-rules";

export const Route = createFileRoute("/admin/settings")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Store Settings — RYFT Admin" },
      { name: "description", content: "Manage store settings for the RYFT fashion accessories store." },
      { property: "og:title", content: "Store Settings \u2014 RYFT Admin" },
      { property: "og:description", content: "Manage store settings for the RYFT fashion accessories store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminSettingsPage,
});

// The editor copies the saved values into its form when it opens. Wait until they have loaded, or
// saving could publish the built-in defaults over the real ones.
function AdminSettingsPage() {
  const ready = useShop((s) => s.catalogReady);
  if (!ready) return <div className="container-page py-16" role="status">Loading settings…</div>;
  return <AdminSettingsForm />;
}

function AdminSettingsForm() {
  const shop = useShop();
  const current = shop.storeSettings;

  const [storeName, setStoreName] = useState(current.storeName);
  const [tagline, setTagline] = useState(current.tagline);
  const [freeThreshold, setFreeThreshold] = useState(current.freeShippingThreshold);
  const [standardFee, setStandardFee] = useState(current.standardShippingFee);
  const [expressFee, setExpressFee] = useState(current.expressShippingFee);
  const [addressLines, setAddressLines] = useState(current.addressLines.join("\n"));
  const [phone, setPhone] = useState(current.phone);
  const [whatsapp, setWhatsapp] = useState(current.whatsapp);
  const [email, setEmail] = useState(current.email);
  const [instagram, setInstagram] = useState(current.instagram);
  const [facebook, setFacebook] = useState(current.facebook);
  const [youtube, setYoutube] = useState(current.youtube);
  const [aboutText, setAboutText] = useState(current.aboutText);
  const [footerAbout, setFooterAbout] = useState(current.footerAbout);
  const [copyrightText, setCopyrightText] = useState(current.copyrightText);

  // Admin Profile & Security State
  const adminAuth = shop.adminAuth || DEFAULT_ADMIN_AUTH;
  const saveCloudAdminCredentials = useServerFn(updateAdminCredentialsFn);
  const [adminName, setAdminName] = useState(shop.user?.name || adminAuth.name);
  const [adminEmail, setAdminEmail] = useState(shop.user?.email || adminAuth.email);
  const [adminPhone, setAdminPhone] = useState(shop.user?.phone || adminAuth.phone);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingCredentials, setSavingCredentials] = useState(false);

  const handleSaveAdminSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextEmail = adminEmail.trim().toLowerCase();
    if (!nextEmail || !nextEmail.includes("@")) {
      toast.error("Please enter a valid admin login email");
      return;
    }
    if (!currentPassword) {
      toast.error("Current password is required to update owner credentials");
      return;
    }
    if (newPassword) {
      if (newPassword.length < 8) {
        toast.error("New password must be at least 8 characters");
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error("New passwords do not match");
        return;
      }
    }

    setSavingCredentials(true);
    try {
      const updated = await saveCloudAdminCredentials({
        data: {
          name: adminName.trim(),
          phone: adminPhone.trim(),
          newEmail: nextEmail,
          currentPassword,
          newPassword: newPassword || "",
        },
      });
      await supabase.auth.refreshSession();
      shop.updateUser({
        name: updated.name || adminName.trim(),
        email: updated.email,
        phone: updated.phone || adminPhone.trim(),
      });
      shop.updateAdminCredentials({
        name: updated.name || adminName.trim(),
        email: updated.email,
        phone: updated.phone || adminPhone.trim(),
      });
      setAdminEmail(updated.email);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Store owner email & password updated!", {
        description: `Future /admin/login sign-ins will use ${updated.email}.`,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update admin credentials.");
    } finally {
      setSavingCredentials(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const shippingRules = {
      freeShippingThreshold: Number(freeThreshold),
      standardShippingFee: Number(standardFee),
      expressShippingFee: Number(expressFee),
    };
    const problem = validateShippingRules(shippingRules);
    if (problem) {
      toast.error(problem);
      return;
    }

    const updated: Partial<StoreSettings> = {
      storeName,
      tagline,
      addressLines: addressLines.split("\n").map((l) => l.trim()).filter(Boolean),
      phone,
      whatsapp,
      email,
      instagram,
      facebook,
      youtube,
      aboutText,
      footerAbout,
      copyrightText,
    };

    // Shipping fees are saved where the order function reads them, so checkout charges what the cart shows.
    try {
      await publishShippingRules(shippingRules);
    } catch (error) {
      toast.error("Could not save the shipping fees", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
      return;
    }
    shop.updateStoreSettings({ ...updated, ...shippingRules });
    if (await syncStoreSettings()) toast.success("Store settings updated successfully");
  };

  const handleResetDefaults = () => {
    if (confirm("Reset store configuration to initial default values?")) {
      shop.resetToDefaults();
      toast.success("Store configuration restored to factory defaults");
    }
  };

  return (
    <div className="p-5 md:p-8 space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">
            Store & Courier Settings
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure courier fees, free shipping milestones, Thalassery contact info, and footer text.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            className="text-xs text-muted-foreground hover:text-foreground gap-1"
          >
            <RotateCcw className="size-3" /> Reset to Defaults
          </Button>
          <Button
            type="submit"
            form="settings-form"
            size="sm"
            className="bg-primary hover:bg-primary-hover font-bold text-xs uppercase tracking-wider gap-1.5 shadow-sm"
          >
            <Save className="size-3.5" /> Save Settings
          </Button>
        </div>
      </div>

      <form id="settings-form" onSubmit={handleSave} className="space-y-6">
        {/* Admin Account & Security Credentials */}
        <section className="rounded-sm border-2 border-secondary/20 bg-card p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="size-5 text-secondary" />
              <div>
                <h2 className="font-display-italic text-2xl text-secondary">
                  Admin Account & Security
                </h2>
                <p className="text-xs text-muted-foreground">
                  Update store owner profile and password for handing over to the client.
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={() => void handleSaveAdminSecurity({ preventDefault() {} } as React.FormEvent)}
              disabled={savingCredentials}
              size="sm"
              className="bg-secondary hover:bg-secondary/90 text-highlight font-bold text-xs uppercase tracking-wider gap-1.5"
            >
              <KeyRound className="size-3.5" /> {savingCredentials ? "Saving..." : "Save Admin Credentials"}
            </Button>
          </div>

          <div className="rounded bg-secondary/5 border border-secondary/10 p-3 text-xs text-muted-foreground">
            💡 <strong>Handoff Tip:</strong> When delivering this store to the business owner, update their real email, mobile number, and set a private admin password below. These will become their permanent login credentials.
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="adm-name" className="text-xs font-semibold">Store Owner Name</Label>
              <Input
                id="adm-name"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="e.g. Muhammed Suhail"
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="adm-email" className="text-xs font-semibold">Admin Login Email</Label>
              <Input
                id="adm-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@ryft.in"
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div>
              <Label htmlFor="adm-phone" className="text-xs font-semibold">Admin Mobile Number</Label>
              <Input
                id="adm-phone"
                value={adminPhone}
                onChange={(e) => setAdminPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1 h-9 text-xs"
              />
            </div>
          </div>

          {/* Change Password Sub-section */}
          <div className="rounded border bg-surface/50 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Lock className="size-4 text-primary" />
              <span className="text-xs font-bold text-secondary uppercase tracking-wider">Change Admin Password</span>
              <span className="text-[11px] text-muted-foreground">(Leave blank if keeping current password)</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="adm-cur-pass" className="text-xs font-semibold">Current Password</Label>
                <Input
                  id="adm-cur-pass"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label htmlFor="adm-new-pass" className="text-xs font-semibold">New Password</Label>
                <Input
                  id="adm-new-pass"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label htmlFor="adm-conf-pass" className="text-xs font-semibold">Confirm New Password</Label>
                <Input
                  id="adm-conf-pass"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Shipping & Delivery Configuration */}
        <section className="rounded-sm border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b pb-3">
            <Truck className="size-5 text-primary" />
            <h2 className="font-display-italic text-2xl text-secondary">Shipping & Courier Fees</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="free-thresh" className="text-xs font-semibold">
                Free Shipping Threshold (₹)
              </Label>
              <Input
                id="free-thresh"
                type="number"
                required
                value={freeThreshold}
                min={0}
                step={1}
                onChange={(e) => setFreeThreshold(Number(e.target.value))}
                className="mt-1 h-9 text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">Standard courier is free when the cart total is above this amount.</p>
            </div>

            <div>
              <Label htmlFor="std-fee" className="text-xs font-semibold">
                Standard Shipping Fee (₹)
              </Label>
              <Input
                id="std-fee"
                type="number"
                required
                value={standardFee}
                min={0}
                step={1}
                onChange={(e) => setStandardFee(Number(e.target.value))}
                className="mt-1 h-9 text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">Charged on standard courier below the threshold.</p>
            </div>

            <div>
              <Label htmlFor="exp-fee" className="text-xs font-semibold">
                Express Air Courier Fee (₹)
              </Label>
              <Input
                id="exp-fee"
                type="number"
                required
                value={expressFee}
                min={0}
                step={1}
                onChange={(e) => setExpressFee(Number(e.target.value))}
                className="mt-1 h-9 text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">Flat charge for express courier. Applies to cash on delivery and online payment.</p>
            </div>
          </div>
        </section>

        {/* Store Brand & Contact Information */}
        <section className="rounded-sm border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b pb-3">
            <Settings className="size-5 text-secondary" />
            <h2 className="font-display-italic text-2xl text-secondary">Brand & Contact Details</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="st-name" className="text-xs font-semibold">Store Name</Label>
              <Input
                id="st-name"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="st-tag" className="text-xs font-semibold">Tagline</Label>
              <Input
                id="st-tag"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="st-phone" className="text-xs font-semibold">Store Phone</Label>
              <Input
                id="st-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="st-wa" className="text-xs font-semibold">WhatsApp Chat URL / Number</Label>
              <Input
                id="st-wa"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="st-email" className="text-xs font-semibold">Support Email</Label>
              <Input
                id="st-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="st-insta" className="text-xs font-semibold">Instagram Handle</Label>
              <Input
                id="st-insta"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="st-addr" className="text-xs font-semibold">
                Store Physical Address (One line per row)
              </Label>
              <Textarea
                id="st-addr"
                rows={3}
                value={addressLines}
                onChange={(e) => setAddressLines(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>
          </div>
        </section>

        {/* Footer & Content Customization */}
        <section className="rounded-sm border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b pb-3">
            <ShieldCheck className="size-5 text-secondary" />
            <h2 className="font-display-italic text-2xl text-secondary">Footer & Brand Copy</h2>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="st-foot" className="text-xs font-semibold">Footer About Blurb</Label>
              <Textarea
                id="st-foot"
                rows={2}
                value={footerAbout}
                onChange={(e) => setFooterAbout(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="st-about" className="text-xs font-semibold">About Page Main Story</Label>
              <Textarea
                id="st-about"
                rows={3}
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="st-copy" className="text-xs font-semibold">Copyright Footer Text</Label>
              <Input
                id="st-copy"
                value={copyrightText}
                onChange={(e) => setCopyrightText(e.target.value)}
                className="mt-1 h-9 text-xs"
              />
            </div>
          </div>
        </section>
      </form>
    </div>
  );
}
