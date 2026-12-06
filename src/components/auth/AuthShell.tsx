import type { ReactNode } from "react";
import heroImg from "@/assets/cat-chains.jpg";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="container-page grid gap-10 py-10 md:grid-cols-2 md:items-center md:py-16">
      <div className="relative hidden aspect-[4/5] overflow-hidden rounded-sm md:block">
        <img src={heroImg} alt="" className="size-full object-cover" />
        <div className="bg-tile-overlay absolute inset-0" />
        <p className="absolute bottom-8 left-8 font-display-italic text-6xl text-overlay-foreground">Wear the <span className="text-highlight">vibe</span></p>
      </div>
      <div className="mx-auto w-full max-w-sm">
        <h1 className="font-display-italic text-5xl text-secondary">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
