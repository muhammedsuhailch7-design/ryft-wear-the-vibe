import { formatINR } from "@/lib/pricing";

export function SummaryRow({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "success" | "primary" }) {
  return (
    <div className={`flex items-center justify-between ${strong ? "text-base font-bold" : "text-sm"}`}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className={`tabular-nums ${tone === "success" ? "text-success" : tone === "primary" ? "text-primary" : ""}`}>{value}</span>
    </div>
  );
}

export const money = (n: number) => (n === 0 ? "Free" : formatINR(n));
