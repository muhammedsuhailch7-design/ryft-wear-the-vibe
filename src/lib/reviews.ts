import { supabase } from '@/integrations/supabase/client';

// Reviews are read and written through database functions. The database decides who may write
// (a delivered order with the product) and computes every total, so nothing here is trusted.

export const REVIEWS_PAGE_SIZE = 10;
export const REVIEW_TITLE_MAX = 80;
export const REVIEW_BODY_MAX = 1000;

export type Review = {
  id: string;
  rating: number;
  title: string;
  body: string;
  author: string;
  createdAt: string;
  pinned: boolean;
  verified: boolean;
  isBest?: boolean;
};

export type ReviewSummary = {
  count: number;
  average: number;
  counts: Record<'1' | '2' | '3' | '4' | '5', number>;
};

export type ReviewSort = 'newest' | 'highest' | 'lowest';

export type ProductReviews = { summary: ReviewSummary; best: Review | null; total: number; rows: Review[] };

export type MyReview = { eligible: boolean; review: { id: string; rating: number; title: string; body: string; hidden: boolean } | null };

export type AdminReview = {
  id: string;
  productId: string;
  productName: string;
  rating: number;
  title: string;
  body: string;
  author: string;
  hidden: boolean;
  pinned: boolean;
  createdAt: string;
};

export const EMPTY_REVIEW_SUMMARY: ReviewSummary = { count: 0, average: 0, counts: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 } };

/** Share of reviews for one star level, as a whole percentage (0 when there are no reviews). */
export function starShare(summary: ReviewSummary, star: 1 | 2 | 3 | 4 | 5): number {
  if (summary.count <= 0) return 0;
  return Math.round((summary.counts[String(star) as '1'] / summary.count) * 100);
}

export async function fetchProductReviews(productId: string, opts: { rating?: number | null; sort?: ReviewSort; page?: number } = {}): Promise<ProductReviews> {
  const { data, error } = await supabase.rpc('product_reviews', {
    p_product: productId,
    p_rating: opts.rating ?? undefined,
    p_sort: opts.sort ?? 'newest',
    p_limit: REVIEWS_PAGE_SIZE,
    p_offset: (opts.page ?? 0) * REVIEWS_PAGE_SIZE,
  });
  if (error) throw new Error(error.message);
  const r = data as unknown as ProductReviews;
  return { summary: r.summary ?? EMPTY_REVIEW_SUMMARY, best: r.best ?? null, total: r.total ?? 0, rows: r.rows ?? [] };
}

let summaryCache: Promise<Record<string, { count: number; average: number }>> | null = null;

/** Average and count per product for the small stars on cards. Loaded once per page visit. */
export function fetchRatingSummaries(): Promise<Record<string, { count: number; average: number }>> {
  summaryCache ??= (async () => {
    const { data, error } = await supabase.rpc('product_rating_summaries');
    if (error) throw new Error(error.message);
    return (data ?? {}) as unknown as Record<string, { count: number; average: number }>;
  })().catch((e) => {
    summaryCache = null;
    throw e;
  });
  return summaryCache;
}

export function resetRatingSummaries() {
  summaryCache = null;
}

export async function fetchMyReview(productId: string): Promise<MyReview> {
  const { data, error } = await supabase.rpc('my_product_review', { p_product: productId });
  if (error) throw new Error(error.message);
  return data as unknown as MyReview;
}

export async function submitReview(input: { productId: string; rating: number; title: string; body: string }) {
  const { error } = await supabase.rpc('submit_product_review', {
    p_product: input.productId,
    p_rating: input.rating,
    p_title: input.title.trim(),
    p_body: input.body.trim(),
  });
  if (error) throw new Error(error.message);
  resetRatingSummaries();
}

export async function fetchAdminReviews(productId?: string, page = 0, pageSize = 50): Promise<{ total: number; rows: AdminReview[] }> {
  const { data, error } = await supabase.rpc('admin_list_reviews', { p_product: productId || undefined, p_limit: pageSize, p_offset: page * pageSize });
  if (error) throw new Error(error.message);
  return data as unknown as { total: number; rows: AdminReview[] };
}

export async function setReviewState(id: string, state: { hidden: boolean; pinned: boolean }): Promise<void> {
  const { error } = await supabase.rpc('admin_set_review', { p_id: id, p_hidden: state.hidden, p_pinned: state.pinned });
  if (error) throw new Error(error.message);
  resetRatingSummaries();
}
