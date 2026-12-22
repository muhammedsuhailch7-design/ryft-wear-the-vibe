import { useEffect, useState } from "react";

import { ReviewForm } from "@/components/product/ReviewForm";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fetchMyReview, type MyReview } from "@/lib/reviews";

/** Write or edit the signed-in customer's review of one product (used from My Orders). */
export function ReviewDialog({ product, onClose }: { product: { id: string; name: string } | null; onClose: () => void }) {
  const [mine, setMine] = useState<MyReview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setMine(null);
    setError("");
    if (!product) return;
    fetchMyReview(product.id).then(setMine).catch((e) => setError(e instanceof Error ? e.message : "Could not load."));
  }, [product]);

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>{mine?.review ? "Edit your review" : "Write a review"}</DialogTitle></DialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {product && mine && !mine.eligible && <p className="text-sm text-muted-foreground">You can review this product once your order with it is delivered.</p>}
        {product && mine?.eligible && <ReviewForm productId={product.id} productName={product.name} initial={mine.review} onDone={onClose} />}
        {product && !mine && !error && <p className="text-sm text-muted-foreground" role="status">Loading…</p>}
      </DialogContent>
    </Dialog>
  );
}
