import { Link } from "@tanstack/react-router";
import { useState } from "react";
import ryftLogoPng from "@/assets/ryft-logo.png";
import { cn } from "@/lib/utils";

export function LogoImage({
  className,
  alt = "Ryft — Wear the Vibe",
}: {
  className?: string;
  alt?: string;
}) {
  const [useFallback, setUseFallback] = useState(false);

  if (useFallback) {
    return (
      <span className={cn("inline-flex items-center font-display-italic text-2xl md:text-3xl tracking-tight select-none", className)}>
        <span className="text-primary">R</span>
        <span className="text-secondary">YFT</span>
      </span>
    );
  }

  return (
    <img
      src={ryftLogoPng}
      alt={alt}
      width={517}
      height={247}
      className={cn("h-9 w-auto md:h-11 object-contain", className)}
      onError={() => setUseFallback(true)}
    />
  );
}

export function Logo({
  className,
  imgClassName,
  onClick,
}: {
  className?: string;
  imgClassName?: string;
  onClick?: () => void;
}) {
  return (
    <Link
      to="/"
      aria-label="Ryft — home"
      className={cn("inline-flex shrink-0 items-center", className)}
      onClick={onClick}
    >
      <LogoImage className={imgClassName} />
    </Link>
  );
}
