import { Link } from "@tanstack/react-router";
import logo from "@/assets/ryft-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" aria-label="Ryft — home" className={cn("inline-flex shrink-0 items-center", className)}>
      <img src={logo.url} alt="Ryft — Wear the Vibe" width={655} height={298} className="h-9 w-auto md:h-11" />
    </Link>
  );
}
