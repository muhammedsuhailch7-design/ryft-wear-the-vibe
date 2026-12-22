# Product reviews (design, approved 2026-12-22)

## Intent
Build trust for new visitors with real reviews from customers who received the product.

## Goals
- Signed-in customer with a **Delivered** order containing the product can post one review per product (editable): 1-5 stars, optional title and text.
- Reviews publish immediately; the owner can hide any review and pin one as "best".
- Product page: average, count, per-star bars, highlighted best review, star filter with counts, sort (newest/highest/lowest), paging (10).
- Small star rating and count on product cards once a product has reviews.
- Admin Reviews page: list, hide/show, pin.

## Non-goals
Photos, store replies, helpful votes, approval-first moderation, schema.org markup (later).

## Approaches
1. **Reviews table + RPCs (chosen):** a `product_reviews` table; posting, summary and paged listing go through SECURITY DEFINER functions that check the caller (delivered order, not fully returned/cancelled) and compute totals in the database. Matches the existing orders/sales-report pattern; cannot be faked from the browser.
2. Store reviews inside `orders.data`: no new table, but summaries across products need scanning all orders. Rejected.
3. Client-side only with direct table writes: cheap but verified-purchase cannot be enforced. Rejected.

## Rules
- Verified: caller owns an order with status Delivered that contains the product, and the product line is not fully returned (received/requested returns).
- Display name: first name + last initial only. No phone/email.
- Best review: pinned one if any, else highest stars, then longest text, then newest (only reviews with text; falls back to highest stars).
- Hidden reviews are excluded from every total and list.
- Totals come from the database (all reviews, not the loaded page).

## Left to builder (my calls)
Page size 10; title max 80 chars, text max 1000; star filter is single-select.
