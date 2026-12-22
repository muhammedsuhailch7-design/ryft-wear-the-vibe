import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { StarRating } from "@/components/product/StarRating";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/pricing";
import { fetchAdminReviews, setReviewState, type AdminReview } from "@/lib/reviews";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/reviews")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Reviews — RYFT Admin" }, { name: "robots", content: "noindex" }] }),
  component: AdminReviews,
});

const PAGE = 50;

function AdminReviews() {
  const [rows, setRows] = useState<AdminReview[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    fetchAdminReviews(undefined, page, PAGE)
      .then((r) => { setRows(r.rows); setTotal(r.total); })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load reviews."))
      .finally(() => setLoading(false));
  }, [page]);
  useEffect(load, [load]);

  const update = async (r: AdminReview, state: { hidden: boolean; pinned: boolean }, done: string) => {
    setBusy(r.id);
    try {
      await setReviewState(r.id, state);
      toast.success(done);
      load();
    } catch (e) {
      toast.error("Could not update", { description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setBusy(null);
    }
  };

  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="space-y-5 p-5 md:p-8">
      <div className="border-b pb-5">
        <h1 className="font-display-italic text-3xl text-secondary md:text-5xl">Reviews</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">Reviews from verified buyers appear on the site straight away. Hide any you don&apos;t want shown, or pin one as the best review for its product.</p>
      </div>
      {error && <p role="alert" className="rounded-sm border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">{error}</p>}

      <div className={cn("space-y-3", loading && "opacity-60")}>
        {rows.map((r) => (
          <article key={r.id} className={cn("rounded-sm border bg-card p-4 shadow-sm", r.hidden && "bg-muted/40")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <StarRating value={r.rating} />
                <span className="text-sm font-semibold">{r.productName}</span>
                {r.pinned && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Best review</span>}
                {r.hidden && <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">Hidden</span>}
              </div>
              <span className="text-[11px] text-muted-foreground">{r.author} · {formatDate(r.createdAt)}</span>
            </div>
            {r.title && <p className="mt-2 text-sm font-semibold">{r.title}</p>}
            {r.body && <p className="mt-1 whitespace-pre-line text-sm text-foreground/90">{r.body}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" disabled={busy === r.id}
                onClick={() => update(r, { hidden: !r.hidden, pinned: false }, r.hidden ? "Review is visible again" : "Review hidden")}>
                {r.hidden ? "Show" : "Hide"}
              </Button>
              {!r.hidden && (
                <Button type="button" size="sm" variant="outline" className="h-7 text-xs" disabled={busy === r.id}
                  onClick={() => update(r, { hidden: false, pinned: !r.pinned }, r.pinned ? "Unpinned" : "Pinned as the best review")}>
                  {r.pinned ? "Unpin best" : "Pin as best"}
                </Button>
              )}
            </div>
          </article>
        ))}
        {!loading && rows.length === 0 && !error && <p className="py-10 text-center text-sm text-muted-foreground">No reviews yet.</p>}
      </div>

      {total > PAGE && (
        <div className="flex items-center justify-between text-xs">
          <Button type="button" variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-muted-foreground">Page {page + 1} of {pages} · {total} reviews</span>
          <Button type="button" variant="outline" size="sm" disabled={page + 1 >= pages || loading} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
