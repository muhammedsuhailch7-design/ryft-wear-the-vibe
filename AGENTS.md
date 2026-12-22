## Project ownership

This repository is maintained directly by the RYFT team. It is not Lovable-only:
the code, database schema and integrations can be changed here by hand.

- **Branches.** Work on a feature branch and merge to `main` only after it builds
  and is tested. `main` is what the live site (ryft.co.in) is deployed from.
  Do not force-push or rewrite pushed history on `main`.
- **Database.** Schema changes go in `drizzle/` (schema and migrations). Run them
  against our own Supabase project with `DATABASE_URL`; never edit the live
  database by hand without a migration in the repo.
- **Generated files.** Files whose header says "automatically generated"
  (`src/integrations/supabase/*`, `src/routeTree.gen.ts`) are overwritten while
  Lovable is still connected. Avoid hand edits until the move off Lovable is
  finished, then they can be owned here.
- **Secrets.** Never commit secret values. Keep them in `.env` locally (ignored by
  git) and in the hosting provider's secret store. See `.env.example`.
- **Payments and AI.** Razorpay runs on our own keys (`RAZORPAY_KEY_ID`,
  `RAZORPAY_KEY_SECRET`). Do not depend on `LOVABLE_API_KEY` or Lovable
  connectors for new work.
- **Hosting.** The site is moving off Lovable to separate hosting. Lovable
  references in the code are legacy and should be removed as part of that move.

## Storefront architecture

- Cloud Auth is the only trusted customer identity; never restore customer identity or privileges from browser storage. This prevents account and role spoofing.
- Admin access is checked server-side against protected user_roles using the signed-in caller; local admin settings never grant access. This prevents browser-state privilege escalation.
- Username-only owner accounts map normalized usernames to synthetic emails and unique profile usernames; signup never grants roles. This supports sign-in without an inbox while preserving explicit owner approval.
- Customer profiles, addresses, favorites, and orders are owner-scoped Cloud records; only the guest cart remains browser-local. This lets customers retrieve their data across devices.
- Orders are created through the authenticated checkout function and atomic database procedure, which validates catalog prices, stock, variants, and coupons and deduplicates retries. Client totals are never trusted.
- Keep the imported admin screens isolated from live customer data until a separately authorized admin workflow is implemented. Local editing tools do not grant server privileges.
- External payment code is added only after the selected provider connection succeeds; an unconnected payment option must never simulate a paid order.
- Pending online orders use the shared payment recovery screen, which rechecks provider-confirmed status on opening and focus and reuses the stored provider order for retries; this prevents duplicate charges and false confirmation.
- Keep legal pages as public storefront routes using shared store contacts; privacy disclosures must match actual services and published analytics settings, not assumed practices.

- Sitemap URLs are derived from required route-level staticData.sitemap decisions and the existing public catalog; exclude admin subtrees and private flows to avoid advertising internal pages.
