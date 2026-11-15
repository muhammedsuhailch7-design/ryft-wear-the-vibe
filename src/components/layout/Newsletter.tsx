import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NewsletterForm({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const [email, setEmail] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) {
          toast.error("Please enter a valid email");
          return;
        }
        toast.success("You're on the list!", { description: "Watch your inbox for new drops and offers." });
        setEmail("");
      }}
      className={cn("flex w-full gap-2", className)}
    >
      <label htmlFor={`nl-${tone}`} className="sr-only">
        Email address
      </label>
      <input
        id={`nl-${tone}`}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        className={cn(
          "h-11 min-w-0 flex-1 rounded-sm border px-3 text-sm outline-none transition focus:ring-2",
          tone === "dark"
            ? "border-secondary-foreground/25 bg-secondary-foreground/5 text-secondary-foreground placeholder:text-secondary-foreground/50 focus:ring-highlight"
            : "border-input bg-background focus:ring-ring",
        )}
      />
      <Button type="submit" variant={tone === "dark" ? "highlight" : "default"}>
        Subscribe
      </Button>
    </form>
  );
}
