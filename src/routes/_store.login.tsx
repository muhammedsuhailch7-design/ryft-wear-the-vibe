import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Lock, Mail, Phone, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import logo from "@/assets/ryft-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useShop, type User } from "@/store/shop";

export const Route = createFileRoute("/_store/login")({
  head: () => ({
    meta: [
      { title: "Log In — RYFT" },
      { name: "description", content: "Sign in to your Ryft account with email or phone OTP." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const login = useShop((s) => s.login);

  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("suhail@example.com");
  const [phone, setPhone] = useState("9876543210");
  const [password, setPassword] = useState("••••••••");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email");
      return;
    }

    const isAdmin = email.toLowerCase() === "admin@ryft.in";

    const user: User = {
      id: isAdmin ? "u-admin" : `u-${Date.now().toString().slice(-4)}`,
      name: isAdmin ? "Ryft Store Owner" : "Muhammed Suhail",
      email: email.toLowerCase(),
      phone: phone || "+91 98765 43210",
      role: isAdmin ? "admin" : "customer",
      createdAt: new Date().toISOString(),
    };

    login(user);
    if (isAdmin) {
      navigate({ to: "/admin" });
    } else {
      navigate({ to: "/profile" });
    }
  };

  const handleSendOtp = () => {
    if (!phone || phone.length < 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }
    setOtpSent(true);
    setOtp("749216"); // prefill demo OTP
    toast.success("OTP Sent!", { description: "Use demo OTP 749216" });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length < 4) {
      toast.error("Please enter the 6-digit OTP");
      return;
    }

    const user: User = {
      id: `u-${Date.now().toString().slice(-4)}`,
      name: "Suhail (Mobile)",
      email: `${phone}@ryft.in`,
      phone: `+91 ${phone}`,
      role: "customer",
      createdAt: new Date().toISOString(),
    };

    login(user);
    navigate({ to: "/profile" });
  };

  const handleGoogleLogin = () => {
    const user: User = {
      id: "u-google",
      name: "Google Customer",
      email: "google.user@example.com",
      phone: "+91 98471 23456",
      role: "customer",
      createdAt: new Date().toISOString(),
    };
    login(user);
    navigate({ to: "/profile" });
  };

  const handleQuickDemo = (type: "customer" | "admin") => {
    if (type === "admin") {
      const adminUser: User = {
        id: "u-admin",
        name: "Ryft Store Owner",
        email: "admin@ryft.in",
        phone: "+91 98765 43210",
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
            <img src={logo.url} alt="RYFT — Wear the Vibe" className="h-12 w-auto mx-auto" />
          </Link>
          <h1 className="mt-4 font-display-italic text-3xl text-secondary">
            Welcome to Ryft
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Sign in to track orders, manage addresses and save favorites.
          </p>
        </div>

        {/* Demo Fast Logins for reviewers / store owner */}
        <div className="mb-6 rounded border border-highlight/40 bg-highlight/10 p-3 text-xs">
          <p className="font-bold text-secondary flex items-center gap-1.5 mb-2">
            <Sparkles className="size-3.5 text-primary" /> Fast Demo Access:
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
              <Lock className="size-3.5" /> Store Admin Panel
            </Button>
          </div>
        </div>

        {/* Google OAuth Button */}
        <Button
          type="button"
          variant="outline"
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center gap-2 mb-4 h-10 text-xs font-semibold"
        >
          <svg className="size-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          Continue with Google
        </Button>

        <div className="relative mb-5 text-center text-xs text-muted-foreground after:absolute after:inset-x-0 after:top-1/2 after:-z-10 after:border-t">
          <span className="bg-card px-2">or continue with</span>
        </div>

        {/* Auth Tabs: Email vs Phone OTP */}
        <Tabs value={authMethod} onValueChange={(v) => setAuthMethod(v as any)}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="email" className="text-xs">
              <Mail className="size-3.5" /> Email
            </TabsTrigger>
            <TabsTrigger value="phone" className="text-xs">
              <Phone className="size-3.5" /> Phone OTP
            </TabsTrigger>
          </TabsList>

          {/* Email Tab */}
          <TabsContent value="email">
            <form onSubmit={handleEmailLogin} className="space-y-3">
              <div>
                <Label htmlFor="login-email" className="text-xs font-semibold">
                  Email Address
                </Label>
                <Input
                  id="login-email"
                  type="email"
                  required
                  placeholder="suhail@example.com (or admin@ryft.in)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label htmlFor="login-password" className="text-xs font-semibold">
                  Password
                </Label>
                <Input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <Button type="submit" size="lg" className="w-full mt-2 text-xs font-bold uppercase tracking-wider">
                Sign In <ArrowRight className="size-4" />
              </Button>
            </form>
          </TabsContent>

          {/* Phone OTP Tab */}
          <TabsContent value="phone">
            {!otpSent ? (
              <div className="space-y-3">
                <div>
                  <Label htmlFor="login-phone" className="text-xs font-semibold">
                    10-digit Mobile Number
                  </Label>
                  <div className="flex gap-2 mt-1">
                    <span className="grid place-items-center rounded border bg-surface px-2.5 text-xs font-mono">
                      +91
                    </span>
                    <Input
                      id="login-phone"
                      type="tel"
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      maxLength={10}
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={handleSendOtp}
                  size="lg"
                  className="w-full mt-2 text-xs font-bold uppercase tracking-wider"
                >
                  Send OTP Code
                </Button>
              </div>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  OTP sent to <strong>+91 {phone}</strong>
                </p>
                <div>
                  <Label htmlFor="otp-input" className="text-xs font-semibold">
                    Enter 6-digit OTP
                  </Label>
                  <Input
                    id="otp-input"
                    type="text"
                    required
                    placeholder="749216"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                    className="mt-1 h-9 text-center font-mono text-base tracking-widest"
                  />
                </div>
                <Button type="submit" size="lg" className="w-full mt-2 text-xs font-bold uppercase tracking-wider">
                  Verify & Log In
                </Button>
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="w-full text-center text-xs text-muted-foreground hover:text-foreground mt-2"
                >
                  Change phone number
                </button>
              </form>
            )}
          </TabsContent>
        </Tabs>

        {/* Switch to Signup */}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/signup" className="font-semibold text-primary underline underline-offset-2">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
