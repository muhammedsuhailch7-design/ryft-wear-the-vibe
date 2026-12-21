<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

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
