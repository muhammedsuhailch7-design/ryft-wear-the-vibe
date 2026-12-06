import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Mail, Phone, ShieldCheck, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LogoImage } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sendEmailOtpFn, verifyEmailOtpFn } from "@/lib/otp-api";
import { DEFAULT_ADMIN_AUTH, useShop, type User } from "@/store/shop";

export const Route = createFileRoute("/_store/signup")({
  head: () => ({
    meta: [
      { title: "Sign Up — RYFT" },
      { name: "description", content: "Create an account with verified Email OTP." },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const login = useShop((s) => s.login);
  const adminAuth = useShop((s) => s.adminAuth) || DEFAULT_ADMIN_AUTH;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const normalizedEmail = email.trim().toLowerCase();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleSendVerification = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim() || !normalizedEmail || !normalizedEmail.includes("@")) {
      toast.error("Please enter your full name and a valid email address");
      return;
    }

    if (normalizedEmail === adminAuth.email.trim().toLowerCase()) {
      toast.error("This email is reserved. Please use the login page.");
      return;
    }

    setSending(true);
    try {
      const result = await sendEmailOtpFn({ data: { email: normalizedEmail } });
      if (!result.ok) {
        if (result.retryAfterSeconds) {
          setCooldown(Math.min(result.retryAfterSeconds, 60));
        }
        toast.error(result.error || "Failed to send verification code");
        return;
      }

      setOtpSent(true);
      setOtp("");
      setCooldown(60);
      toast.success(`Verification OTP sent to ${normalizedEmail}`, {
        description: "Enter the 6-digit code within 5 minutes to complete signup.",
      });
    } catch {
      toast.error("Unable to send verification code. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const handleVerifyAndSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error("Please enter the 6-digit OTP code");
      return;
    }

    setVerifying(true);
    try {
      const result = await verifyEmailOtpFn({ data: { email: normalizedEmail, otp: otp.trim() } });
      if (!result.ok) {
        if (result.invalidated) {
          setOtp("");
          setOtpSent(false);
        }
        toast.error(result.error || "Invalid OTP code");
        return;
      }

      const newUser: User = {
        id: `u-${Date.now().toString().slice(-4)}`,
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim() ? `+91 ${phone.replace("+91", "").trim()}` : "",
        role: "customer",
        createdAt: new Date().toISOString(),
      };

      login(newUser);
      toast.success("Email verified! Account created.");
      navigate({ to: "/profile" });
    } catch {
      toast.error("Verification failed. Please try again.");
    } finally {
      setVerifying(false);
    }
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
            Verify your email with a one-time code to create your Ryft account safely.
          </p>
        </div>

        {!otpSent ? (
          <form onSubmit={handleSendVerification} className="space-y-3.5">
            <div>
              <Label htmlFor="reg-name" className="text-xs font-semibold flex items-center gap-1.5">
                <UserCheck className="size-3.5 text-muted-foreground" /> Full Name <span className="text-primary">*</span>
              </Label>
              <Input
                id="reg-name"
                required
                placeholder="e.g. Muhammed Suhail"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 h-10 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="reg-email" className="text-xs font-semibold flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" /> Email Address <span className="text-primary">*</span>
              </Label>
              <Input
                id="reg-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-10 text-xs"
              />
            </div>

            <div>
              <Label htmlFor="reg-phone" className="text-xs font-semibold flex items-center gap-1.5">
                <Phone className="size-3.5 text-muted-foreground" /> Phone Number (optional)
              </Label>
              <Input
                id="reg-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-10 text-xs"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={sending || cooldown > 0}
              className="w-full mt-2 bg-primary hover:bg-primary-hover text-xs font-bold uppercase tracking-wider h-11 shadow-sm"
            >
              {sending
                ? "Sending Verification Code..."
                : cooldown > 0
                  ? `Wait ${cooldown}s`
                  : "Send Verification OTP"}{" "}
              <ArrowRight className="size-4" />
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndSignup} className="space-y-4">
            <div className="rounded border border-primary/20 bg-primary/5 p-3 text-xs flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-secondary truncate">Code sent to {normalizedEmail}</p>
                <p className="text-[11px] text-muted-foreground">
                  Single-use OTP expires in 5 minutes
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtp("");
                }}
                className="text-[11px] font-bold text-primary underline hover:opacity-80 shrink-0"
              >
                Change
              </button>
            </div>

            <div>
              <Label htmlFor="signup-otp" className="text-xs font-semibold flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-primary" /> 6-Digit Email OTP
              </Label>
              <Input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit code"
                className="mt-1.5 h-11 text-center font-mono text-xl tracking-[0.3em] font-bold"
                autoFocus
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={verifying}
              className="w-full bg-primary hover:bg-primary-hover text-xs font-bold uppercase tracking-wider h-11 shadow-sm"
            >
              {verifying ? "Verifying..." : "Verify & Create Account"} <ArrowRight className="size-4" />
            </Button>

            <div className="text-center">
              <button
                type="button"
                disabled={sending || cooldown > 0}
                onClick={() => void handleSendVerification()}
                className="text-xs text-muted-foreground hover:text-foreground underline disabled:opacity-50 disabled:no-underline"
              >
                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Didn't receive code? Resend OTP"}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
