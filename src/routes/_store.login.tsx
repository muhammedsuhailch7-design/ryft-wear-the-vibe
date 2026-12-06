import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Lock, MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LogoImage } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_ADMIN_AUTH, useShop, type User } from "@/store/shop";

export const Route = createFileRoute("/_store/login")({
  head: () => ({
    meta: [
      { title: "Customer Login — RYFT" },
      { name: "description", content: "Sign in with your mobile number and OTP." },
    ],
  }),
  component: LoginPage,
});

const normalizeIndianPhone = (value: string) => value.replace(/\D/g, "").slice(-10);

const DEMO_OTP = "749216";

function LoginPage() {
  const navigate = useNavigate();
  const login = useShop((s) => s.login);
  const adminAuth = useShop((s) => s.adminAuth) || DEFAULT_ADMIN_AUTH;

  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const cleanPhone = normalizeIndianPhone(phone);
  const adminCleanPhone = normalizeIndianPhone(adminAuth.phone);
  const isAdminPhone = Boolean(cleanPhone) && cleanPhone === adminCleanPhone;

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (cleanPhone.length !== 10) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }
    setOtpSent(true);
    setOtp("");
    setAdminPassword("");
    toast.success(`OTP sent to +91 ${cleanPhone}`, {
      description: `Test mode OTP: ${DEMO_OTP} (Connect an SMS provider for live SMS)`,
    });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim() !== DEMO_OTP) {
      toast.error("Invalid OTP code", {
        description: `Please enter the 6-digit OTP (${DEMO_OTP} in test mode).`,
      });
      return;
    }

    if (isAdminPhone) {
      if (adminPassword !== adminAuth.password) {
        toast.error("Incorrect Admin Password", {
          description: "Please enter your store owner password to continue.",
        });
        return;
      }

      const adminUser: User = {
        id: "u-admin",
        name: adminAuth.name,
        email: adminAuth.email,
        phone: adminAuth.phone,
        role: "admin",
        createdAt: new Date().toISOString(),
      };

      login(adminUser);
      navigate({ to: "/admin" });
      return;
    }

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

  return (
    <div className="container-page py-10 md:py-16 flex justify-center">
      <div className="w-full max-w-md rounded-sm border bg-card p-6 sm:p-8 shadow-sm">
        {/* Header with Ryft logo */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-block">
            <LogoImage className="h-12 w-auto mx-auto" />
          </Link>
          <h1 className="mt-4 font-display-italic text-3xl text-secondary">
            Customer Login
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Enter your mobile number to receive a one-time password (OTP).
          </p>
        </div>

        <div className="space-y-4">
          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <Label htmlFor="cust-phone" className="text-xs font-semibold">
                  10-Digit Mobile Number
                </Label>
                <div className="flex gap-2 mt-1.5">
                  <span className="grid place-items-center rounded border bg-surface px-3 text-xs font-mono font-bold text-secondary">
                    +91
                  </span>
                  <Input
                    id="cust-phone"
                    type="tel"
                    required
                    maxLength={14}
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
                <MessageSquare className="size-4" /> Send OTP Code
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded border border-primary/20 bg-primary/5 p-3 text-xs flex items-center justify-between">
                <div>
                  <p className="font-semibold text-secondary">OTP sent to +91 {cleanPhone}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Enter the 6-digit code sent to your mobile
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp("");
                    setAdminPassword("");
                  }}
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
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter OTP"
                  className="mt-1.5 h-11 text-center font-mono text-xl tracking-[0.3em] font-bold"
                  autoFocus
                />
              </div>

              {isAdminPhone && (
                <div>
                  <Label htmlFor="admin-pass" className="text-xs font-semibold flex items-center gap-1.5">
                    <Lock className="size-3.5 text-secondary" /> Password
                  </Label>
                  <Input
                    id="admin-pass"
                    type="password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-1.5 h-10 text-xs"
                  />
                </div>
              )}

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
                    toast.success(`New OTP sent to +91 ${cleanPhone}`, {
                      description: `Test mode OTP: ${DEMO_OTP}`,
                    });
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground underline"
                >
                  Didn't receive code? Resend OTP
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
