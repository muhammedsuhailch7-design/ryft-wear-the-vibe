import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Lock, MessageSquare, Phone, ShieldAlert, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LogoImage } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useShop, type User } from "@/store/shop";

export const Route = createFileRoute("/_store/login")({
  head: () => ({
    meta: [
      { title: "Log In — RYFT" },
      { name: "description", content: "Fast mobile OTP login for Ryft shoppers." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const login = useShop((s) => s.login);
  const adminAuth = useShop((s) => s.adminAuth);

  // View state: 'customer' (Phone OTP) vs 'admin' (Password)
  const [isAdminMode, setIsAdminMode] = useState(false);

  // Customer Phone OTP State
  const [phone, setPhone] = useState("9876543210");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  // Admin Credentials State
  const [adminEmail, setAdminEmail] = useState(adminAuth?.email || "admin@ryft.in");
  const [adminPassword, setAdminPassword] = useState("");

  // 1. Customer: Send OTP
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim().replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }
    setOtpSent(true);
    setOtp("749216"); // Prefilled for instant demo testing
    toast.success("OTP Sent Successfully!", {
      description: `SMS OTP sent to +91 ${cleanPhone}. (Demo OTP: 749216)`,
    });
  };

  // 2. Customer: Verify OTP
  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length < 4) {
      toast.error("Please enter the 6-digit OTP code");
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, "");
    const user: User = {
      id: `u-${Date.now().toString().slice(-4)}`,
      name: `Ryft Shopper (${cleanPhone.slice(-4)})`,
      email: `${cleanPhone}@customer.ryft.in`,
      phone: `+91 ${cleanPhone}`,
      role: "customer",
      createdAt: new Date().toISOString(),
    };

    login(user);
    navigate({ to: "/profile" });
  };

  // 3. Admin: Secure Password Login
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedEmail = (adminAuth?.email || "admin@ryft.in").trim().toLowerCase();
    const expectedPassword = adminAuth?.password || "admin";

    if (adminEmail.trim().toLowerCase() !== expectedEmail) {
      toast.error("Unrecognized Admin Email", {
        description: "Please enter the registered store owner email.",
      });
      return;
    }

    if (adminPassword !== expectedPassword) {
      toast.error("Incorrect Admin Password", {
        description: "Please check your password or reset it from settings.",
      });
      return;
    }

    const adminUser: User = {
      id: "u-admin",
      name: adminAuth?.name || "Ryft Store Owner",
      email: adminAuth?.email || "admin@ryft.in",
      phone: adminAuth?.phone || "+91 98765 43210",
      role: "admin",
      createdAt: new Date().toISOString(),
    };

    login(adminUser);
    navigate({ to: "/admin" });
  };

  // Fast Demo Shortcut for client presentation
  const handleQuickDemo = (type: "customer" | "admin") => {
    if (type === "admin") {
      const adminUser: User = {
        id: "u-admin",
        name: adminAuth?.name || "Ryft Store Owner",
        email: adminAuth?.email || "admin@ryft.in",
        phone: adminAuth?.phone || "+91 98765 43210",
        role: "admin",
        createdAt: "2026-01-01",
      };
      login(adminUser);
      navigate({ to: "/admin" });
    } else {
      const custUser: User = {
        id: "u-cust",
        name: "Muhammed Suhail",
        email: "suhail@example.com",
        phone: "+91 98765 43210",
        role: "customer",
        createdAt: "2026-02-15",
      };
      login(custUser);
      navigate({ to: "/profile" });
    }
  };

  return (
    <div className="container-page py-10 md:py-16 flex justify-center">
      <div className="w-full max-w-md rounded-sm border bg-card p-6 sm:p-8 shadow-sm">
        {/* Header with Ryft logo */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-block">
            <LogoImage className="h-12 w-auto mx-auto" />
          </Link>

          {!isAdminMode ? (
            <>
              <h1 className="mt-4 font-display-italic text-3xl text-secondary">
                Customer Mobile Login
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Enter your mobile number to receive a one-time password (OTP). No passwords to remember!
              </p>
            </>
          ) : (
            <>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded bg-secondary px-2.5 py-1 text-[11px] font-bold text-highlight uppercase tracking-wider">
                <ShieldAlert className="size-3.5" /> Store Owner Access
              </div>
              <h1 className="mt-2 font-display-italic text-3xl text-secondary">
                Store Admin Login
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Sign in with your private store owner email and password.
              </p>
            </>
          )}
        </div>

        {/* CUSTOMER OTP LOGIN FLOW */}
        {!isAdminMode ? (
          <div className="space-y-4">
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <Label htmlFor="cust-phone" className="text-xs font-semibold">
                    10-Digit Mobile Number
                  </Label>
                  <div className="flex gap-2 mt-1.5">
                    <span className="grid place-items-center rounded border bg-surface px-3 text-xs font-mono font-bold text-secondary">
                      🇮🇳 +91
                    </span>
                    <Input
                      id="cust-phone"
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-10 text-sm font-mono tracking-wider"
                      autoFocus
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Courier delivery updates & order receipts will be sent to this number.
                  </p>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-primary hover:bg-primary-hover text-xs font-bold uppercase tracking-wider h-11 shadow-sm"
                >
                  <MessageSquare className="size-4" /> Send OTP Code via SMS
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="rounded border border-primary/20 bg-primary/5 p-3 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-secondary">OTP sent to +91 {phone}</p>
                    <p className="text-[11px] text-muted-foreground">Demo code <strong>749216</strong> prefilled</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOtpSent(false)}
                    className="text-[11px] font-bold text-primary underline hover:opacity-80"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <Label htmlFor="otp-input" className="text-xs font-semibold">
                    Enter 6-Digit OTP Code
                  </Label>
                  <Input
                    id="otp-input"
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="749216"
                    className="mt-1.5 h-11 text-center font-mono text-xl tracking-[0.3em] font-bold"
                    autoFocus
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-primary hover:bg-primary-hover text-xs font-bold uppercase tracking-wider h-11 shadow-sm"
                >
                  Verify & Sign In <ArrowRight className="size-4" />
                </Button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      toast.success("New OTP Sent!", { description: "Use code 749216" });
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground underline"
                  >
                    Didn't receive code? Resend OTP
                  </button>
                </div>
              </form>
            )}

            {/* Switch to Admin Mode */}
            <div className="pt-6 border-t text-center">
              <button
                type="button"
                onClick={() => {
                  setIsAdminMode(true);
                  setAdminPassword("");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary transition-colors"
              >
                <Lock className="size-3.5" /> Store Owner / Admin Login →
              </button>
            </div>
          </div>
        ) : (
          /* ADMIN PASSWORD LOGIN FLOW */
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <Label htmlFor="admin-email" className="text-xs font-semibold">
                Store Owner Email
              </Label>
              <Input
                id="admin-email"
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@ryft.in"
                className="mt-1.5 h-10 text-xs"
                autoFocus
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="admin-pass" className="text-xs font-semibold">
                  Admin Password
                </Label>
                <span className="text-[11px] text-muted-foreground">Demo pass: <code>admin</code></span>
              </div>
              <Input
                id="admin-pass"
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 h-10 text-xs"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full bg-secondary hover:bg-secondary/90 text-highlight text-xs font-bold uppercase tracking-wider h-11 shadow-sm"
            >
              <ShieldCheck className="size-4" /> Sign In to Admin Panel
            </Button>

            <div className="pt-4 border-t text-center">
              <button
                type="button"
                onClick={() => setIsAdminMode(false)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" /> Back to Customer Mobile Login
              </button>
            </div>
          </form>
        )}

        {/* Demo Fast Access for client review */}
        <div className="mt-8 rounded border border-highlight/40 bg-highlight/10 p-3 text-xs">
          <p className="font-bold text-secondary flex items-center gap-1.5 mb-2">
            <Sparkles className="size-3.5 text-primary" /> Fast Demo Review:
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleQuickDemo("customer")}
              className="text-xs h-8"
            >
              <UserCheck className="size-3.5" /> Customer View
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleQuickDemo("admin")}
              className="text-xs h-8 bg-secondary text-highlight hover:bg-secondary/90"
            >
              <Lock className="size-3.5" /> Store Admin View
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
