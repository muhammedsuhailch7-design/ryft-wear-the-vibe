import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recordRefund, recordReturn, refundedTotal, resolveReturn } from "@/lib/order-adjustments";
import { formatDate, formatINR } from "@/lib/pricing";
import { useShop, type Order, type OrderReturn, type RefundMethod } from "@/store/shop";

const REFUND_METHODS: { value: RefundMethod; label: string }[] = [
  { value: "razorpay", label: "Razorpay refund" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];
const REASONS = ["Wrong size", "Damaged or defective", "Not as described", "Changed mind", "Wrong item sent", "Other"];
const selectCls = "mt-1 h-9 w-full rounded border bg-background px-2 text-xs";

const lineKey = (i: { productId: string; color: string; size?: string }) => `${i.productId}|${i.color}|${i.size ?? ""}`;

/** Quantity of each order line that has not been returned yet (rejected returns do not count). */
function remainingByLine(order: Order): Map<string, number> {
  const left = new Map<string, number>();
  for (const it of order.items) left.set(lineKey(it), (left.get(lineKey(it)) ?? 0) + it.qty);
  for (const r of order.returns ?? []) {
    if (r.status === "rejected") continue;
    for (const it of r.items) left.set(lineKey(it), (left.get(lineKey(it)) ?? 0) - it.qty);
  }
  return left;
}

const moneyCollected = (o: Order) => (o.payment === "razorpay" && o.paymentStatus === "paid") || (o.payment === "cod" && o.status === "Delivered");

const RETURN_BADGE: Record<OrderReturn["status"], string> = {
  requested: "bg-amber-100 text-amber-800",
  received: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
};

export function OrderReturnsRefunds({ orderId }: { orderId: string }) {
  const order = useShop((s) => s.orders.find((o) => o.id === orderId));
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"" | "return" | "refund">("");

  // return form
  const [qtys, setQtys] = useState<Record<string, number>>({});
  const [reason, setReason] = useState(REASONS[0]!);
  const [returnStatus, setReturnStatus] = useState<"requested" | "received">("received");
  const [restock, setRestock] = useState(true);
  const [returnNote, setReturnNote] = useState("");

  // refund form
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<RefundMethod>("razorpay");
  const [reference, setReference] = useState("");
  const [refundNote, setRefundNote] = useState("");

  const remaining = useMemo(() => (order ? remainingByLine(order) : new Map<string, number>()), [order]);
  if (!order) return null;

  const refunded = refundedTotal(order);
  const refundLeft = Math.max(0, order.total - refunded);
  const canReturn = order.status !== "Cancelled" && order.status !== "Pending payment";
  const canRefund = moneyCollected(order);
  const lines = order.items
    .filter((it, i, all) => all.findIndex((x) => lineKey(x) === lineKey(it)) === i)
    .map((it) => ({ ...it, left: remaining.get(lineKey(it)) ?? 0 }));

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      toast.success(done);
      return true;
    } catch (e) {
      toast.error("Could not save", { description: e instanceof Error ? e.message : "Please try again." });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = lines
      .filter((l) => (qtys[lineKey(l)] ?? 0) > 0)
      .map((l) => ({ productId: l.productId, color: l.color, size: l.size, qty: qtys[lineKey(l)]! }));
    if (items.length === 0) {
      toast.error("Enter a quantity for at least one item");
      return;
    }
    const ok = await run(
      () => recordReturn({ orderId, items, reason, status: returnStatus, restock: returnStatus === "received" && restock, note: returnNote.trim() }),
      returnStatus === "received" ? "Return recorded" : "Return request recorded",
    );
    if (ok) {
      setQtys({});
      setReturnNote("");
      setMode("");
    }
  };

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isInteger(value) || value < 1 || value > refundLeft) {
      toast.error(`Enter a whole amount from ₹1 to ${formatINR(refundLeft)}`);
      return;
    }
    if (!window.confirm(`Record a refund of ${formatINR(value)} for order ${order.id}?\n\nThis only records money you have already sent back. A refund record cannot be edited or deleted afterwards.`)) return;
    const ok = await run(() => recordRefund({ orderId, amount: value, method, reference: reference.trim(), note: refundNote.trim() }), "Refund recorded");
    if (ok) {
      setAmount("");
      setReference("");
      setRefundNote("");
      setMode("");
    }
  };

  return (
    <div className="border rounded p-3 bg-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow text-muted-foreground text-[10px]">Returns & refunds</p>
        <div className="flex gap-1.5">
          <Button type="button" size="sm" variant={mode === "return" ? "default" : "outline"} className="h-7 text-xs" disabled={!canReturn || busy}
            title={canReturn ? undefined : "Returns are only for confirmed orders"} onClick={() => setMode(mode === "return" ? "" : "return")}>
            Record return
          </Button>
          <Button type="button" size="sm" variant={mode === "refund" ? "default" : "outline"} className="h-7 text-xs" disabled={!canRefund || refundLeft === 0 || busy}
            title={canRefund ? undefined : "Money has not been collected for this order yet"}
            onClick={() => { setAmount(String(refundLeft)); setMode(mode === "refund" ? "" : "refund"); }}>
            Record refund
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded bg-surface p-2"><span className="block text-[10px] text-muted-foreground">Order total</span><strong>{formatINR(order.total)}</strong></div>
        <div className="rounded bg-surface p-2"><span className="block text-[10px] text-muted-foreground">Refunded</span><strong className={refunded > 0 ? "text-destructive" : ""}>{formatINR(refunded)}</strong></div>
        <div className="rounded bg-surface p-2"><span className="block text-[10px] text-muted-foreground">Left to refund</span><strong>{canRefund ? formatINR(refundLeft) : "—"}</strong></div>
      </div>
      {!canRefund && <p className="text-[11px] text-muted-foreground">Refunds can be recorded once the money is collected: an online payment that went through, or a cash on delivery order that is delivered.</p>}

      {mode === "return" && (
        <form onSubmit={submitReturn} className="space-y-3 rounded border bg-surface p-3">
          <p className="text-xs font-semibold">Items coming back</p>
          {lines.map((l) => (
            <div key={lineKey(l)} className="flex items-center justify-between gap-3 text-xs">
              <span>{l.name} <span className="text-muted-foreground">· {l.color}{l.size ? ` · ${l.size}` : ""} · {l.left} left to return</span></span>
              <Input type="number" min={0} max={l.left} step={1} disabled={l.left === 0} value={qtys[lineKey(l)] ?? 0} aria-label={`Quantity of ${l.name} to return`}
                onChange={(e) => setQtys({ ...qtys, [lineKey(l)]: Math.max(0, Math.min(l.left, Math.floor(Number(e.target.value) || 0))) })} className="h-8 w-16 text-xs" />
            </div>
          ))}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ret-reason" className="text-xs font-semibold">Reason</Label>
              <select id="ret-reason" className={selectCls} value={reason} onChange={(e) => setReason(e.target.value)}>
                {REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="ret-status" className="text-xs font-semibold">Status</Label>
              <select id="ret-status" className={selectCls} value={returnStatus} onChange={(e) => setReturnStatus(e.target.value as "requested" | "received")}>
                <option value="received">Items received back</option>
                <option value="requested">Requested, not received yet</option>
              </select>
            </div>
          </div>
          {returnStatus === "received" && (
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} /> Put the items back in stock</label>
          )}
          <Input value={returnNote} onChange={(e) => setReturnNote(e.target.value)} maxLength={300} placeholder="Note (optional)" className="h-8 text-xs" />
          <Button type="submit" size="sm" disabled={busy} className="text-xs">Save return</Button>
        </form>
      )}

      {mode === "refund" && (
        <form onSubmit={submitRefund} className="space-y-3 rounded border bg-surface p-3">
          <p className="text-[11px] text-muted-foreground">Send the money first (in Razorpay, UPI, bank or cash), then record it here. This does not send any money.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="ref-amount" className="text-xs font-semibold">Amount (₹, up to {formatINR(refundLeft)})</Label>
              <Input id="ref-amount" type="number" min={1} max={refundLeft} step={1} required value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 h-9 text-xs" />
            </div>
            <div>
              <Label htmlFor="ref-method" className="text-xs font-semibold">Sent through</Label>
              <select id="ref-method" className={selectCls} value={method} onChange={(e) => setMethod(e.target.value as RefundMethod)}>
                {REFUND_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
          </div>
          <Input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} placeholder="Reference, e.g. refund ID or UPI transaction number (optional)" className="h-8 text-xs" />
          <Input value={refundNote} onChange={(e) => setRefundNote(e.target.value)} maxLength={300} placeholder="Note (optional)" className="h-8 text-xs" />
          <Button type="submit" size="sm" disabled={busy} className="text-xs">Save refund</Button>
        </form>
      )}

      {(order.returns?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Returns</p>
          {order.returns!.map((r) => (
            <div key={r.id} className="rounded border p-2 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize ${RETURN_BADGE[r.status]}`}>{r.status}</span> <span className="text-muted-foreground">{formatDate(r.date)}</span></span>
                {r.status === "received" && <span className="text-[11px] text-muted-foreground">{r.restocked ? "Back in stock" : "Not restocked"}</span>}
              </div>
              <p>{r.items.map((i) => `${i.qty} × ${i.name} (${i.color}${i.size ? `, ${i.size}` : ""})`).join("; ")}</p>
              <p className="text-muted-foreground">{r.reason}{r.note ? ` — ${r.note}` : ""}</p>
              {r.status === "requested" && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" disabled={busy} onClick={() => run(() => resolveReturn(order.id, r.id, "received", true), "Return received, items back in stock")}>Received, restock</Button>
                  <Button type="button" size="sm" variant="outline" className="h-7 text-xs" disabled={busy} onClick={() => run(() => resolveReturn(order.id, r.id, "received", false), "Return received")}>Received, don&apos;t restock</Button>
                  <Button type="button" size="sm" variant="ghost" className="h-7 text-xs text-destructive" disabled={busy} onClick={() => window.confirm("Reject this return request?") && run(() => resolveReturn(order.id, r.id, "rejected", false), "Return rejected")}>Reject</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {(order.refunds?.length ?? 0) > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Refunds</p>
          {order.refunds!.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2 text-xs">
              <span><strong className="text-destructive">−{formatINR(r.amount)}</strong> <span className="text-muted-foreground">via {REFUND_METHODS.find((m) => m.value === r.method)?.label ?? r.method}{r.reference ? ` · ${r.reference}` : ""}{r.note ? ` · ${r.note}` : ""}</span></span>
              <span className="font-mono text-[10px] text-muted-foreground">{formatDate(r.date)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
