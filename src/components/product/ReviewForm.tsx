import { Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REVIEW_BODY_MAX, REVIEW_TITLE_MAX, submitReview } from "@/lib/reviews";
import { cn } from "@/lib/utils";

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function ReviewForm({
  productId,
  productName,
  initial,
  onDone,
}: {
  productId: string;
  productName: string;
  initial?: { rating: number; title: string; body: string } | null;
  onDone: () => void;
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      toast.error("Choose a star rating");
      return;
    }
    setBusy(true);
    try {
      await submitReview({ productId, rating, title, body });
      toast.success(initial ? "Review updated" : "Thanks for your review");
      onDone();
    } catch (err) {
      toast.error("Could not save your review", { description: err instanceof Error ? err.message : "Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-muted-foreground">How was the {productName}?</p>
      <div>
        <div role="radiogroup" aria-label="Star rating" className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded p-0.5">
              <Star className={cn("size-7 transition", n <= rating ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40 hover:text-amber-400")} />
            </button>
          ))}
          <span className="ml-2 text-xs text-muted-foreground">{WORDS[rating]}</span>
        </div>
      </div>
      <div>
        <Label htmlFor="review-title" className="text-xs font-semibold">Title (optional)</Label>
        <Input id="review-title" value={title} maxLength={REVIEW_TITLE_MAX} onChange={(e) => setTitle(e.target.value)} placeholder="Sum it up in a few words" className="mt-1" />
      </div>
      <div>
        <Label htmlFor="review-body" className="text-xs font-semibold">Your review (optional)</Label>
        <textarea
          id="review-body"
          value={body}
          maxLength={REVIEW_BODY_MAX}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          placeholder="What did you like or not like? How is the fit and quality?"
          className="mt-1 w-full rounded border bg-background px-3 py-2 text-sm"
        />
        <p className="mt-0.5 text-right text-[11px] text-muted-foreground">{body.length}/{REVIEW_BODY_MAX}</p>
      </div>
      <Button type="submit" disabled={busy} className="w-full">{busy ? "Saving…" : initial ? "Update review" : "Submit review"}</Button>
      <p className="text-[11px] text-muted-foreground">Your review shows your first name and last initial, with a Verified purchase tag.</p>
    </form>
  );
}
