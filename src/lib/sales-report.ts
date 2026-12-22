import { supabase } from '@/integrations/supabase/client';

// Sales report data. The database (admin_sales_report) does the filtering, paging and totals, so the
// numbers cover every order, not just the ones loaded in the browser.

export type PaymentState = 'paid' | 'pending' | 'cod_collected' | 'cod_to_collect' | 'cancelled';

export type SalesFilters = {
  from?: string; // ISO time, inclusive
  to?: string; // ISO time, exclusive
  payment: '' | 'cod' | 'online';
  paymentState: '' | PaymentState;
  status: string;
  delivery: '' | 'standard' | 'express';
  coupon: '' | 'with' | 'without';
  search: string;
  includeTest: boolean;
};

export const EMPTY_SALES_FILTERS: SalesFilters = {
  payment: '',
  paymentState: '',
  status: '',
  delivery: '',
  coupon: '',
  search: '',
  includeTest: false,
};

export type SalesRow = {
  id: string;
  createdAt: string;
  customer: string;
  phone: string;
  itemCount: number;
  payment: string;
  paymentState: PaymentState;
  status: string;
  delivery: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon: string;
  refunded: number;
  returnState: 'none' | 'requested' | 'received' | 'rejected';
  test: boolean;
};

export type SalesSummary = {
  orders: number;
  saleOrders: number;
  cancelledOrders: number;
  pendingPaymentOrders: number;
  subtotal: number;
  discounts: number;
  shipping: number;
  /** Orders that count as sales: everything except cancelled and unpaid online orders. */
  sales: number;
  refunds: number;
  /** Sales minus the refunds given on those orders. */
  netSales: number;
  /** Money actually received: online payments that went through, plus cash on delivery once delivered. */
  cashIn: number;
  /** cashIn minus every refund. */
  netCash: number;
  codToCollect: number;
  openReturns: number;
};

export type SalesReport = { summary: SalesSummary; rows: SalesRow[] };

function toArgs(f: SalesFilters, limit: number, offset: number) {
  return {
    p_from: f.from || undefined,
    p_to: f.to || undefined,
    p_payment: f.payment || undefined,
    p_payment_status: f.paymentState || undefined,
    p_status: f.status || undefined,
    p_delivery: f.delivery || undefined,
    p_coupon: f.coupon || undefined,
    p_search: f.search.trim() || undefined,
    p_include_test: f.includeTest,
    p_limit: limit,
    p_offset: offset,
  };
}

export async function fetchSalesReport(filters: SalesFilters, page: number, pageSize: number): Promise<SalesReport> {
  const { data, error } = await supabase.rpc('admin_sales_report', toArgs(filters, pageSize, page * pageSize));
  if (error) throw new Error(error.message);
  return data as unknown as SalesReport;
}

const EXPORT_PAGE = 500;
export const EXPORT_LIMIT = 20000;

/** Every row that matches the filters (up to EXPORT_LIMIT), fetched a page at a time. */
export async function fetchAllSalesRows(filters: SalesFilters): Promise<{ rows: SalesRow[]; truncated: boolean }> {
  const rows: SalesRow[] = [];
  let total = Infinity;
  for (let page = 0; rows.length < total && rows.length < EXPORT_LIMIT; page++) {
    const report = await fetchSalesReport(filters, page, EXPORT_PAGE);
    total = report.summary.orders;
    rows.push(...report.rows);
    if (report.rows.length < EXPORT_PAGE) break;
  }
  return { rows: rows.slice(0, EXPORT_LIMIT), truncated: total > EXPORT_LIMIT };
}

const PAYMENT_STATE_LABEL: Record<PaymentState, string> = {
  paid: 'Paid online',
  pending: 'Awaiting online payment',
  cod_collected: 'COD collected',
  cod_to_collect: 'COD to collect',
  cancelled: 'Cancelled',
};
export const paymentStateLabel = (s: PaymentState) => PAYMENT_STATE_LABEL[s] ?? s;

/** A spreadsheet treats a cell that starts with = + - or @ as a formula, so text cells get a leading quote. */
function csvCell(value: string | number | boolean): string {
  if (typeof value === 'number') return String(value);
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function salesRowsToCsv(rows: SalesRow[]): string {
  const header = [
    'Date', 'Order ID', 'Customer', 'Phone', 'Items', 'Payment type', 'Payment status', 'Delivery status',
    'Delivery method', 'Subtotal', 'Discount', 'Shipping', 'Total', 'Refunded', 'Net after refunds', 'Coupon', 'Return', 'Test payment',
  ];
  const lines = rows.map((r) =>
    [
      r.createdAt, r.id, r.customer, r.phone, r.itemCount, r.payment === 'cod' ? 'Cash on delivery' : 'Online',
      paymentStateLabel(r.paymentState), r.status, r.delivery, r.subtotal, r.discount, r.shipping, r.total, r.refunded,
      r.total - r.refunded, r.coupon, r.returnState === 'none' ? '' : r.returnState, r.test ? 'yes' : '',
    ].map(csvCell).join(','),
  );
  return [header.map(csvCell).join(','), ...lines].join('\r\n');
}

/** Local start of day, as an ISO time. */
export function startOfDay(d: Date): string {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString();
}
export function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}
