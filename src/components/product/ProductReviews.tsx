import { BadgeCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { StarRating } from "@/components/product/StarRating";
import { ReviewForm } from "@/components/product/ReviewForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from "@/lib/pricing";
import {
  EMPTY_REVIEW_SUMMARY,
  fetchMyReview,
  fetchProductReviews,
  REVIEWS_PAGE_SIZE,
  starShare,
  type MyReview,
  type ProductReviews as ProductReviewsData,
  type Review,
  type ReviewSort,
} from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { useShop } from "@/store/shop";

const STARS = [5, 4, 3, 2, 1] as const;

function ReviewCard({ review, highlight }: { review: Review; highlight?: boolean }) {
  return (
    <article className={cn("rounded-sm border p-4", highlight ? "border-amber-300 bg-amber-50/60" : "bg-card")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StarRating value={review.rating} />
        <span className="text-[11px] text-muted-foreground">{formatDate(review.createdAt)}</span>
      </div>
      {review.title && <h4 className="mt-2 text-sm font-semibold text-secondary">{review.title}</h4>}
      {review.body && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{review.body}</p>}
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{review.author}</span>
        {review.verified && <span className="inline-flex items-center gap-1 text-emerald-700"><BadgeCheck className="size-3.5" /> Verified purchase</span>}
      </p>
    </article>
  );
}

export function ProductReviews({ productId, productName }: { productId: string; productName: string }) {
  const user = useShop((s) => s.user);
  const [data, setData] = useState<ProductReviewsData | null>(null);
  const [error, setError] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [sort, setSort] = useState<ReviewSort>("newest");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mine, setMine] = useState<MyReview | null>(null);
  const [writing, setWriting] = useState(false);
  const request = useRef(0);

  const load = useCallback(() => {
    const id = ++request.current;
    setLoading(true);
    setError("");
    fetchProductReviews(productId, { rating, sort, page })
      .then((r) => { if (id === request.current) setData(r); })
      .catch((e) => { if (id === request.current) setError(e instanceof Error ? e.message : "Could not load reviews."); })
      .finally(() => { if (id === request.current) setLoading(false); });
  }, [productId, rating, sort, page]);

  useEffect(load, [load]);

  useEffect(() => {
    setMine(null);
    if (!user) return;
    fetchMyReview(productId).then(setMine).catch(() => setMine(null));
  }, [productId, user]);

  const summary = data?.summary ?? EMPTY_REVIEW_SUMMARY;
  const rows = (data?.rows ?? []).filter((r) => !(rating === null && r.isBest));
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / REVIEWS_PAGE_SIZE));

  const choose = (r: number | null) => { setRating(r); setPage(0); };

  return (
    <section id="reviews" className="container-page border-t py-12 md:py-16" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Customer reviews</p>
          <h2 id="reviews-heading" className="font-display-italic text-3xl text-secondary md:text-4xl">What buyers say</h2>
        </div>
        {mine?.eligible && (
          <Button type="button" onClick={() => setWriting(true)}>{mine.review ? "Edit your review" : "Write a review"}</Button>
        )}
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}

      {summary.count === 0 && !loading ? (
        <p className="mt-6 text-sm text-muted-foreground">No reviews yet. Customers can review this product after their order is delivered.</p>
      ) : (
        <div className="mt-6 grid gap-8 md:grid-cols-[260px_minmax(0,1fr)]">
          <div>
            <p className="font-display-italic text-5xl text-secondary">{summary.average.toFixed(1)}</p>
            <StarRating value={summary.average} size="size-5" className="mt-1" />
            <p className="mt-1 text-xs text-muted-foreground">{summary.count} review{summary.count === 1 ? "" : "s"}</p>
            <div className="mt-4 space-y-1.5" role="group" aria-label="Filter reviews by stars">
              {STARS.map((s) => {
                const n = summary.counts[String(s) as "1"];
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={n === 0}
                    aria-pressed={rating === s}
                    onClick={() => choose(rating === s ? null : s)}
                    className={cn("flex w-full items-center gap-2 rounded px-1.5 py-1 text-xs", rating === s ? "bg-secondary/10 font-semibold" : "hover:bg-accent", n === 0 && "opacity-50")}
                  >
                    <span className="w-8 shrink-0 text-left">{s} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded bg-muted"><span className="block h-full bg-amber-500" style={{ width: `${starShare(summary, s)}%` }} /></span>
                    <span className="w-8 shrink-0 text-right text-muted-foreground">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-5">
            {data?.best && rating === null && (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-700">Best review</p>
                <ReviewCard review={data.best} highlight />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show reviews">
                <button type="button" aria-pressed={rating === null} onClick={() => choose(null)} className={cn("rounded-full border px-3 py-1 text-xs", rating === null ? "bg-secondary text-highlight" : "hover:bg-accent")}>All ({summary.count})</button>
                {STARS.map((s) => (
                  <button key={s} type="button" aria-pressed={rating === s} disabled={summary.counts[String(s) as "1"] === 0} onClick={() => choose(s)} className={cn("rounded-full border px-3 py-1 text-xs disabled:opacity-40", rating === s ? "bg-secondary text-highlight" : "hover:bg-accent")}>
                    {s}★ ({summary.counts[String(s) as "1"]})
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Sort
                <select className="h-8 rounded border bg-background px-2 text-foreground" value={sort} onChange={(e) => { setSort(e.target.value as ReviewSort); setPage(0); }}>
                  <option value="newest">Newest</option>
                  <option value="highest">Highest rated</option>
                  <option value="lowest">Lowest rated</option>
                </select>
              </label>
            </div>

            <div className={cn("space-y-3", loading && "opacity-60")}>
              {rows.map((r) => <ReviewCard key={r.id} review={r} />)}
              {!loading && rows.length === 0 && summary.count > 0 && (
                <p className="text-sm text-muted-foreground">{rating ? `No ${rating}-star reviews.` : "No other reviews yet."}</p>
              )}
            </div>

            {total > REVIEWS_PAGE_SIZE && (
              <div className="flex items-center justify-between text-xs">
                <Button type="button" variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <span className="text-muted-foreground">Page {page + 1} of {pageCount}</span>
                <Button type="button" variant="outline" size="sm" disabled={page + 1 >= pageCount || loading} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            )}
          </div>
        </div>
      )}

      <Dialog open={writing} onOpenChange={setWriting}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{mine?.review ? "Edit your review" : "Write a review"}</DialogTitle></DialogHeader>
          <ReviewForm
            productId={productId}
            productName={productName}
            initial={mine?.review}
            onDone={() => {
              setWriting(false);
              fetchMyReview(productId).then(setMine).catch(() => undefined);
              if (page !== 0 || rating !== null) { setPage(0); setRating(null); } else load();
            }}
          />
        </DialogContent>
      </Dialog>
    </section>
  );
}
