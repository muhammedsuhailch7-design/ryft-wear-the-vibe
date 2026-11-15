import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, action, className }: { eyebrow?: string; title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 md:mb-8", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2 text-primary">{eyebrow}</p>}
        <h2 className="font-display-italic text-3xl text-secondary md:text-5xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}
