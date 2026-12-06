import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Lock, Mail, Phone, ShieldCheck, UserCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LogoImage } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_ADMIN_AUTH, useShop, type User } from "@/store/shop";

export const Route = createFileRoute("/_store/signup")({
  head: () => ({
    meta: [
      { title: "Sign Up — RYFT" },
      { name: "description", content: "Create an account with Ryft." },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const login = useShop((s) => s.login);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const adminAuth = useShop((s) => s.adminAuth) || DEFAULT_ADMIN_AUTH;

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) {
      toast.error("Please fill in required fields");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail === adminAuth.email.trim().toLowerCase()) {
      toast.error("This email is reserved. Please use the login page.");
      return;
    }

    const newUser: User = {
      id: `u-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone ? `+91 ${phone.replace("+91", "").trim()}` : "",
      role: "customer",
      createdAt: new Date().toISOString(),
    };

    login(newUser);
    toast.success("Account created successfully!");
    navigate({ to: "/profile" });
  };

  return (
    <div className="container-page py-10 md:py-16 flex justify-center">
      <div className="w-full max-w-md rounded-sm border bg-card p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <Link to="/" className="inline-block">
            <LogoImage className="h-12 w-auto mx-auto" />
          </Link>
          <h1 className="mt-4 font-display-italic text-3xl text-secondary">
            Join the Ryft Crew
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Sign up to get 10% off your first order, track courier packages, and get early drop access.
          </p>
        </div>

        <form onSubmit={handleSignup} className="space-y-3">
          <div>
            <Label htmlFor="reg-name" className="text-xs font-semibold">
              Full Name <span className="text-primary">*</span>
            </Label>
            <Input
              id="reg-name"
              required
              placeholder="e.g. Muhammed Suhail"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-9 text-xs"
            />
          </div>

          <div>
            <Label htmlFor="reg-email" className="text-xs font-semibold">
              Email Address <span className="text-primary">*</span>
            </Label>
            <Input
              id="reg-email"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-9 text-xs"
            />
          </div>

          <div>
            <Label htmlFor="reg-phone" className="text-xs font-semibold">
              Phone Number
            </Label>
            <div className="flex gap-2 mt-1">
              <span className="grid place-items-center rounded border bg-surface px-2.5 text-xs font-mono">
                +91
              </span>
              <Input
                id="reg-phone"
                type="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={10}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="reg-password" className="text-xs font-semibold">
              Create Password <span className="text-primary">*</span>
            </Label>
            <Input
              id="reg-password"
              type="password"
              required
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-9 text-xs"
            />
          </div>

          <Button type="submit" size="lg" className="w-full mt-4 text-xs font-bold uppercase tracking-wider">
            Create Account <ArrowRight className="size-4" />
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary underline underline-offset-2">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
