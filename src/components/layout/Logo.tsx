import { Link } from "@tanstack/react-router";
import { useState } from "react";
import logo from "@/assets/ryft-logo.png.asset.json";
import { cn } from "@/lib/utils";

/** Fallback rendered when the CDN logo URL fails (e.g. local dev). */
function LogoFallback({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-display-italic text-2xl md:text-3xl tracking-tight",
        className,
      )}
    >
      <span className="text-primary">R</span>
      <span className="text-secondary">YFT</span>
    </span>
  );
}

export function Logo({ className, imgClassName, onClick }: { className?: string; imgClassName?: string; onClick?: () => void }) {
  const [broken, setBroken] = useState(false);

  return (
    <Link to="/" aria-label="Ryft — home" className={cn("inline-flex shrink-0 items-center", className)} onClick={onClick}>
      {broken ? (
        <LogoFallback />
      ) : (
        <img
          src={logo.url}
          alt="Ryft — Wear the Vibe"
          width={655}
          height={298}
          className={cn("h-9 w-auto md:h-11", imgClassName)}
          onError={() => setBroken(true)}
        />
      )}
    </Link>
  );
}
