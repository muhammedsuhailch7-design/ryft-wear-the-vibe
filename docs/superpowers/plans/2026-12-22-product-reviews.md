# Product reviews Implementation Plan

> **For agentic workers:** executed natively in one session (user said "go"); steps are checkboxes.

**Goal:** verified-buyer product reviews with best review, star filter, admin moderation.
**Architecture:** table `product_reviews` (RLS on, no direct policies) accessed only through SECURITY DEFINER RPCs that validate the caller; React components read RPC results.
**Tech Stack:** Supabase Postgres RPCs, TanStack Start, React 19, Tailwind, vitest, PGlite for SQL tests.
**Spec:** docs/superpowers/specs/2026-12-22-product-reviews-design.md

## Global Constraints
- Migration `0009_product_reviews.sql`, safe to run twice. Reviews publish immediately. Page size 10, title max 80, body max 1000. Display name = first name + last initial only.

## Review Focus
- Non-delivered / cancelled / fully returned order cannot review (SQL test).
- Second review by same user edits, not duplicates (SQL test).
- Hidden review excluded from summary, best and lists (SQL test).
- Anonymous visitor can read but not post (SQL test).
- Product with no reviews shows an empty state and no best box (component test).

### Task 1: Migration 0009 (+ PGlite test)
Files: Create `drizzle/migrations/0009_product_reviews.sql`; scratch test `pg/t4.mjs`.
Produces RPCs: `product_reviews(p_product,p_rating,p_sort,p_limit,p_offset)`, `product_rating_summaries()`, `my_product_review(p_product)`, `submit_product_review(p_product,p_rating,p_title,p_body)`, `admin_list_reviews(p_product,p_limit,p_offset)`, `admin_set_review(p_id,p_hidden,p_pinned)`.
- [ ] write SQL, [ ] run twice + assertions for every Review Focus line, [ ] commit.

### Task 2: Types and lib
Files: Modify `src/integrations/supabase/types.ts`; Create `src/lib/reviews.ts` (types `Review`, `ReviewSummary`, `ProductReviewsResult`; `fetchProductReviews`, `fetchRatingSummaries`, `fetchMyReview`, `submitReview`, admin `fetchAdminReviews`, `setReviewVisibility`); test `src/test/reviews.test.ts` (rating math helpers).

### Task 3: Product page reviews
Files: Create `src/components/product/StarRating.tsx`, `ReviewForm.tsx`, `ProductReviews.tsx`; Modify product route (insert section before "You may also like"). Test: empty state; best box; star filter calls fetch with rating.

### Task 4: Write a review from My Orders
Modify `src/routes/_store.profile.tsx`: Delivered orders get "Write a review" per item opening a dialog with `ReviewForm`.

### Task 5: Stars on cards + admin Reviews page
Modify `ProductCard.tsx` (stars+count from `fetchRatingSummaries`, cached once); Create `src/routes/admin.reviews.tsx`; add nav item in `admin.tsx`.

### Task 6: Verify and commit
`tsc`, `bun run test`, `bun run build` (adds routeTree), commit.
