import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate, formatINR } from "@/lib/pricing";
import {
  addDays,
  EMPTY_SALES_FILTERS,
  EXPORT_LIMIT,
  fetchAllSalesRows,
  fetchSalesReport,
  paymentStateLabel,
  salesRowsToCsv,
  startOfDay,
  type PaymentState,
  type SalesFilters,
  type SalesReport,
} from "@/lib/sales-report";
import { ORDER_STEPS } from "@/store/shop";

export const Route = createFileRoute("/admin/sales")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Sales Report — RYFT Admin" },
      { name: "description", content: "Sales history for the RYFT store." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSalesReport,
});

type Preset = "today" | "7d" | "30d" | "month" | "all" | "custom";
const PRESETS: { id: Preset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "all", label: "All time" },
  { id: "custom", label: "Custom" },
];

function presetRange(preset: Exclude<Preset, "custom">): { from?: string; to?: string } {
  const now = new Date();
  const tomorrow = startOfDay(addDays(now, 1));
  switch (preset) {
    case "today": return { from: startOfDay(now), to: tomorrow };
    case "7d": return { from: startOfDay(addDays(now, -6)), to: tomorrow };
    case "30d": return { from: startOfDay(addDays(now, -29)), to: tomorrow };
    case "month": return { from: startOfDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: tomorrow };
    default: return {};
  }
}

const STATE_BADGE: Record<PaymentState, string> = {
  paid: "bg-emerald-100 text-emerald-800",
  cod_collected: "bg-emerald-100 text-emerald-800",
  cod_to_collect: "bg-amber-100 text-amber-800",
  pending: "bg-amber-100 text-amber-800",
  cancelled: "bg-red-100 text-red-800",
};

const selectCls = "mt-1 h-9 w-full rounded border bg-background px-2 text-xs";

function AdminSalesReport() {
  const [preset, setPreset] = useState<Preset>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [filters, setFilters] = useState<SalesFilters>({ ...EMPTY_SALES_FILTERS, ...presetRange("30d") });
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const request = useRef(0);

  const patch = (change: Partial<SalesFilters>) => {
    setFilters((f) => ({ ...f, ...change }));
    setPage(0);
  };

  // Typing in the search box waits a moment before asking the database.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setFilters((f) => (f.search === searchText ? f : { ...f, search: searchText }));
      setPage(0);
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchText]);

  const choosePreset = (next: Preset) => {
    setPreset(next);
    if (next !== "custom") patch(presetRange(next));
  };

  const applyCustom = (fromValue: string, toValue: string) => {
    // <input type="date"> gives yyyy-mm-dd; read it as the admin's local calendar day.
    const parse = (v: string) => {
      const [y, m, d] = v.split("-").map(Number);
      return y && m && d ? new Date(y, m - 1, d) : null;
    };
    const from = parse(fromValue);
    const to = parse(toValue);
    patch({
      from: from ? startOfDay(from) : undefined,
      to: to ? startOfDay(addDays(to, 1)) : undefined,
    });
  };

  useEffect(() => {
    const id = ++request.current;
    setLoading(true);
    setError("");
    fetchSalesReport(filters, page, pageSize)
      .then((r) => { if (id === request.current) setReport(r); })
      .catch((e) => { if (id === request.current) setError(e instanceof Error ? e.message : "Could not load the report."); })
      .finally(() => { if (id === request.current) setLoading(false); });
  }, [filters, page, pageSize]);

  const summary = report?.summary;
  const rows = report?.rows ?? [];
  const totalRows = summary?.orders ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const firstShown = totalRows === 0 ? 0 : page * pageSize + 1;
  const lastShown = Math.min(totalRows, page * pageSize + rows.length);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { rows: all, truncated } = await fetchAllSalesRows(filters);
      const blob = new Blob(["﻿" + salesRowsToCsv(all)], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ryft-sales-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${all.length} orders`, {
        description: truncated ? `Only the newest ${EXPORT_LIMIT.toLocaleString("en-IN")} orders were exported. Narrow the dates to export the rest.` : "The file contains customer names and phone numbers. Keep it private.",
      });
    } catch (e) {
      toast.error("Could not export", { description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setExporting(false);
    }
  };

  const cards = useMemo(() => {
    if (!summary) return [];
    return [
      { label: "Net sales", value: formatINR(summary.netSales), note: `${formatINR(summary.sales)} sales − ${formatINR(summary.refunds)} refunds`, hint: "Orders that count as sales (not cancelled, not awaiting online payment) minus refunds on them." },
      { label: "Sales", value: formatINR(summary.sales), note: `${summary.saleOrders} orders · discounts ${formatINR(summary.discounts)} · shipping ${formatINR(summary.shipping)}`, hint: "Total of orders that count as sales, after discounts and including shipping." },
      { label: "Money received", value: formatINR(summary.cashIn), note: `After refunds: ${formatINR(summary.netCash)}`, hint: "Online payments that went through, plus cash on delivery once the order is delivered." },
      { label: "COD to collect", value: formatINR(summary.codToCollect), note: "Cash on delivery not yet delivered", hint: "Cash on delivery orders that are placed or on the way." },
      { label: "Refunds recorded", value: formatINR(summary.refunds), note: summary.openReturns > 0 ? `${summary.openReturns} return request(s) open` : "No open return requests", hint: "Money you have recorded as sent back to customers." },
      { label: "Orders", value: String(summary.orders), note: `${summary.cancelledOrders} cancelled · ${summary.pendingPaymentOrders} awaiting payment`, hint: "All orders that match the filters, including cancelled ones." },
    ];
  }, [summary]);

  return (
    <div className="p-5 md:p-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-5">
        <div>
          <h1 className="font-display-italic text-3xl md:text-5xl text-secondary">Sales Report</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Every order, with payment, delivery, returns and refunds.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={exportCsv} disabled={exporting || totalRows === 0} className="gap-1.5">
          <Download className="size-3.5" /> {exporting ? "Exporting…" : "Export CSV"}
        </Button>
      </div>

      {/* Filters */}
      <section className="rounded-sm border bg-card p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => choosePreset(p.id)}
              aria-pressed={preset === p.id}
              className={`rounded px-3 py-1.5 text-xs font-semibold ${preset === p.id ? "bg-secondary text-highlight" : "border text-muted-foreground hover:bg-accent"}`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === "custom" && (
          <div className="grid max-w-md grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sr-from" className="text-xs font-semibold">From</Label>
              <Input id="sr-from" type="date" value={customFrom} max={customTo || undefined} className="mt-1 h-9 text-xs"
                onChange={(e) => { setCustomFrom(e.target.value); applyCustom(e.target.value, customTo); }} />
            </div>
            <div>
              <Label htmlFor="sr-to" className="text-xs font-semibold">To</Label>
              <Input id="sr-to" type="date" value={customTo} min={customFrom || undefined} className="mt-1 h-9 text-xs"
                onChange={(e) => { setCustomTo(e.target.value); applyCustom(customFrom, e.target.value); }} />
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <Label htmlFor="sr-search" className="text-xs font-semibold">Search</Label>
            <div className="relative mt-1">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input id="sr-search" value={searchText} onChange={(e) => setSearchText(e.target.value)}
                placeholder="Order ID, name, phone or email" className="h-9 pl-8 text-xs" />
            </div>
          </div>
          <div>
            <Label htmlFor="sr-pay" className="text-xs font-semibold">Payment type</Label>
            <select id="sr-pay" className={selectCls} value={filters.payment} onChange={(e) => patch({ payment: e.target.value as SalesFilters["payment"] })}>
              <option value="">All</option>
              <option value="cod">Cash on delivery</option>
              <option value="online">Online (Razorpay)</option>
            </select>
          </div>
          <div>
            <Label htmlFor="sr-paystate" className="text-xs font-semibold">Payment status</Label>
            <select id="sr-paystate" className={selectCls} value={filters.paymentState} onChange={(e) => patch({ paymentState: e.target.value as SalesFilters["paymentState"] })}>
              <option value="">All</option>
              <option value="paid">Paid online</option>
              <option value="pending">Awaiting online payment</option>
              <option value="cod_collected">COD collected</option>
              <option value="cod_to_collect">COD to collect</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <Label htmlFor="sr-status" className="text-xs font-semibold">Delivery status</Label>
            <select id="sr-status" className={selectCls} value={filters.status} onChange={(e) => patch({ status: e.target.value })}>
              <option value="">All</option>
              {[...ORDER_STEPS, "Pending payment"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="sr-method" className="text-xs font-semibold">Delivery method</Label>
            <select id="sr-method" className={selectCls} value={filters.delivery} onChange={(e) => patch({ delivery: e.target.value as SalesFilters["delivery"] })}>
              <option value="">All</option>
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </div>
          <div>
            <Label htmlFor="sr-coupon" className="text-xs font-semibold">Coupon</Label>
            <select id="sr-coupon" className={selectCls} value={filters.coupon} onChange={(e) => patch({ coupon: e.target.value as SalesFilters["coupon"] })}>
              <option value="">All</option>
              <option value="with">Used a coupon</option>
              <option value="without">No coupon</option>
            </select>
          </div>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
            <label className="flex h-9 items-center gap-2 text-xs">
              <input type="checkbox" checked={filters.includeTest} onChange={(e) => patch({ includeTest: e.target.checked })} />
              Include Razorpay test payments
            </label>
            <Button type="button" variant="ghost" size="sm" className="ml-auto text-xs"
              onClick={() => { setSearchText(""); setPreset("30d"); setCustomFrom(""); setCustomTo(""); setFilters({ ...EMPTY_SALES_FILTERS, ...presetRange("30d") }); setPage(0); }}>
              Reset filters
            </Button>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="rounded-sm border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}

      {/* Summary */}
      <div className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 ${loading ? "opacity-60" : ""}`}>
        {cards.map((c) => (
          <div key={c.label} title={c.hint} className="rounded-sm border bg-card p-4 shadow-sm">
            <span className="eyebrow text-[11px]">{c.label}</span>
            <p className="mt-1.5 font-display-italic text-2xl text-secondary">{c.value}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{c.note}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <section className="rounded-sm border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-xs">
            <thead className="border-b bg-surface text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                {["Date", "Order", "Customer", "Items", "Payment", "Payment status", "Delivery", "Total", "Refunded", "Return"].map((h) => (
                  <th key={h} className={`px-3 py-2.5 font-semibold ${h === "Total" || h === "Refunded" || h === "Items" ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-surface/50">
                  <td className="px-3 py-2.5 whitespace-nowrap">{formatDate(r.createdAt, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="px-3 py-2.5 font-mono text-[11px]">
                    {r.id}
                    {r.test && <span className="ml-1.5 rounded bg-surface px-1 py-0.5 text-[10px] text-muted-foreground">test</span>}
                  </td>
                  <td className="px-3 py-2.5"><span className="block font-semibold">{r.customer || "—"}</span><span className="text-muted-foreground">{r.phone}</span></td>
                  <td className="px-3 py-2.5 text-right">{r.itemCount}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{r.payment === "cod" ? "Cash on delivery" : "Online"}</td>
                  <td className="px-3 py-2.5"><span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${STATE_BADGE[r.paymentState]}`}>{paymentStateLabel(r.paymentState)}</span></td>
                  <td className="px-3 py-2.5 whitespace-nowrap">{r.status}<span className="block text-muted-foreground capitalize">{r.delivery}</span></td>
                  <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">{formatINR(r.total)}{r.coupon && <span className="block text-[10px] font-normal text-muted-foreground">{r.coupon}</span>}</td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">{r.refunded > 0 ? <span className="text-destructive">−{formatINR(r.refunded)}</span> : "—"}</td>
                  <td className="px-3 py-2.5 capitalize">{r.returnState === "none" ? "—" : r.returnState}</td>
                </tr>
              ))}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={10} className="px-3 py-10 text-center text-muted-foreground">No orders match these filters.</td></tr>
              )}
              {loading && rows.length === 0 && (
                <tr><td colSpan={10} className="px-3 py-10 text-center text-muted-foreground" role="status">Loading…</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t p-3 text-xs">
          <span className="text-muted-foreground">Showing {firstShown}–{lastShown} of {totalRows}</span>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-muted-foreground">
              Per page
              <select className="h-8 rounded border bg-background px-1.5" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}>
                {[25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <Button type="button" variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
              <ChevronLeft className="size-4" />
            </Button>
            <span>Page {page + 1} of {pageCount}</span>
            <Button type="button" variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page + 1 >= pageCount || loading} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      <p className="max-w-3xl text-[11px] leading-relaxed text-muted-foreground">
        How this is counted: an order counts as a sale unless it is cancelled or still waiting for online payment. Money received is online
        payments that went through plus cash on delivery once the order is delivered. Refunds are what you have recorded as sent back. This is a
        sales report, not a tax or GST report.
      </p>
    </div>
  );
}
