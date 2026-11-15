import { Link } from "@tanstack/react-router";
import { useState } from "react";
import logo from "@/assets/ryft-logo.png.asset.json";
import { cn } from "@/lib/utils";

// Local copy in /public (works in dev); CDN URL works in production (Lovable hosted)
const LOCAL_LOGO = "/ryft-logo.png";

export function Logo({ className, imgClassName, onClick }: { className?: string; imgClassName?: string; onClick?: () => void }) {
  const [src, setSrc] = useState(LOCAL_LOGO);
  const [triedCdn, setTriedCdn] = useState(false);

  const handleError = () => {
    if (!triedCdn) {
      // Local failed → try CDN
      setTriedCdn(true);
      setSrc(logo.url);
    }
    // Both failed → keep broken img hidden, show text fallback
  };

  const bothFailed = triedCdn && src === logo.url;

  return (
    <Link to="/" aria-label="Ryft — home" className={cn("inline-flex shrink-0 items-center", className)} onClick={onClick}>
      {bothFailed ? (
        <span className={cn("inline-flex items-center font-display-italic text-2xl md:text-3xl tracking-tight", imgClassName)}>
          <span className="text-primary">R</span>
          <span className="text-secondary">YFT</span>
        </span>
      ) : (
        <img
          src={src}
          alt="Ryft — Wear the Vibe"
          width={655}
          height={298}
          className={cn("h-9 w-auto md:h-11", imgClassName)}
          onError={handleError}
        />
      )}
    </Link>
  );
}
