import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Lock, Mail } from "lucide-react";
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
      { name: "description", content: "Sign in with Google or your email address." },
    ],
  }),
  component: LoginPage,
});

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Sign-In")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In"));
    document.head.appendChild(script);
  });
}

function LoginPage() {
  const navigate = useNavigate();
  const login = useShop((s) => s.login);
  const adminAuth = useShop((s) => s.adminAuth) || DEFAULT_ADMIN_AUTH;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

  const completeLoginForEmail = (
    userEmail: string,
    profile?: { name?: string; avatar?: string },
  ) => {
    const cleanEmail = userEmail.trim().toLowerCase();
    const isAdminEmail = cleanEmail === adminAuth.email.trim().toLowerCase();

    if (isAdminEmail) {
      const adminUser: User = {
        id: "u-admin",
        name: adminAuth.name,
        email: adminAuth.email,
        phone: adminAuth.phone,
        avatar: profile?.avatar,
        role: "admin",
        createdAt: new Date().toISOString(),
      };
      login(adminUser);
      navigate({ to: "/admin" });
      return;
    }

    const fallbackName = cleanEmail.split("@")[0]?.replace(/[._-]+/g, " ") || "Ryft Shopper";
    const customerUser: User = {
      id: `u-${Date.now().toString().slice(-4)}`,
      name: profile?.name || fallbackName.replace(/\b\w/g, (c) => c.toUpperCase()),
      email: cleanEmail,
      phone: "",
      avatar: profile?.avatar,
      role: "customer",
      createdAt: new Date().toISOString(),
    };

    login(customerUser);
    navigate({ to: "/profile" });
  };

  const handleGoogleLogin = async () => {
    if (!googleClientId) {
      toast.info("Google Sign-In is not configured yet", {
        description: "Add VITE_GOOGLE_CLIENT_ID to your .env file, or sign in with email below.",
      });
      return;
    }

    setGoogleLoading(true);
    try {
      await loadGoogleScript();
      const oauth2 = window.google?.accounts?.oauth2;
      if (!oauth2) {
        throw new Error("Google OAuth unavailable");
      }

      const client = oauth2.initTokenClient({
        client_id: googleClientId,
        scope: "openid email profile",
        callback: async (resp) => {
          if (resp.error || !resp.access_token) {
            setGoogleLoading(false);
            toast.error("Google sign-in cancelled");
            return;
          }
          try {
            const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: { Authorization: `Bearer ${resp.access_token}` },
            });
            const info = (await res.json()) as {
              email?: string;
              name?: string;
              picture?: string;
            };
            if (!info.email) {
              throw new Error("No email returned from Google");
            }
            completeLoginForEmail(info.email, { name: info.name, avatar: info.picture });
          } catch {
            toast.error("Could not fetch Google account details");
          } finally {
            setGoogleLoading(false);
          }
        },
      });
      client.requestAccessToken();
    } catch {
      setGoogleLoading(false);
      toast.error("Unable to start Google Sign-In");
    }
  };

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    const isAdminEmail = cleanEmail === adminAuth.email.trim().toLowerCase();
    if (isAdminEmail) {
      if (password !== adminAuth.password) {
        toast.error("Incorrect password", {
          description: "Please check your password and try again.",
        });
        return;
      }
      completeLoginForEmail(cleanEmail);
      return;
    }

    if (password.length < 4) {
      toast.error("Please enter a password (minimum 4 characters)");
      return;
    }

    completeLoginForEmail(cleanEmail);
  };

  return (
    <div className="container-page py-10 md:py-16 flex justify-center">
      <div className="w-full max-w-md rounded-sm border bg-card p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <Link to="/" className="inline-block">
            <LogoImage className="h-12 w-auto mx-auto" />
          </Link>
          <h1 className="mt-4 font-display-italic text-3xl text-secondary">
            Customer Login
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Sign in with your Google account or email address.
          </p>
        </div>

        <div className="space-y-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={googleLoading}
            onClick={handleGoogleLogin}
            className="w-full h-11 text-xs font-bold tracking-wide gap-2.5 bg-background hover:bg-surface"
          >
            <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {googleLoading ? "Connecting to Google..." : "Continue with Google"}
          </Button>

          <div className="relative flex items-center py-1">
            <div className="grow border-t" />
            <span className="mx-3 text-[11px] uppercase tracking-wider text-muted-foreground">
              or with email
            </span>
            <div className="grow border-t" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <Label htmlFor="login-email" className="text-xs font-semibold flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" /> Email Address
              </Label>
              <Input
                id="login-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-10 text-xs"
                autoFocus
              />
            </div>

            <div>
              <Label htmlFor="login-password" className="text-xs font-semibold flex items-center gap-1.5">
                <Lock className="size-3.5 text-muted-foreground" /> Password
              </Label>
              <Input
                id="login-password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-10 text-xs"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full bg-primary hover:bg-primary-hover text-xs font-bold uppercase tracking-wider h-11 shadow-sm"
            >
              Sign In <ArrowRight className="size-4" />
            </Button>
          </form>

          <p className="pt-2 text-center text-xs text-muted-foreground">
            New to Ryft?{" "}
            <Link to="/signup" className="font-semibold text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
