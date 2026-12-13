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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
## Application rules
- The homepage hero uses a project-owned CDN asset and an in-page fallback on image failure, keeping the reserved image area stable without retry loops.
- Keep the interior wizard in a root-scoped React context; room photos remain in memory and are sent only for an explicitly requested analysis, avoiding unnecessary retention.
- Run image analysis inside a validated server function using the generated AI Gateway contract; no model credentials enter browser code.
- Products come only from the connected Google Sheet (server-side, cached); the AI picks IDs, and the server resolves them, computes totals from sheet prices and enforces the budget, so no price or link is ever AI-invented.
- Load the complete sheet using values:batchGet with A1 notation in query parameters and coalesce concurrent reads; this avoids encoded sheet names in gateway paths and fixed row limits before category filtering.
- Give each screen its own TanStack content route and head metadata so navigation and direct links remain valid.
- Derive AI catalogue eligibility from the shared renovation policy; finishing-only analysis skips product loading and returns advice without bundles, while other modes use shared room-specific eligibility (including sheet rugs/tiles), prioritize selected groups, resolve IDs and enforce budget to avoid room-blocking category gates.
- Append city ordering information from resolved products on the server; only actual selected stores are named and unverified delivery remains qualified, so AI omissions cannot hide the city or imply guaranteed stock.
- Vision prompts are built server-side by `buildVisionPrompt` in features/interior/vision.ts; geometry/window/door/perspective preservation is always included and the mode overrides the furniture keep-toggle, so the client cannot drop those rules.
- The assistant receives the live sheet catalogue (filtered to the project budget) server-side and may name only those products; chat photos are sent with one message and never stored in history, to keep localStorage small.
- Palettes come from a strict JSON-schema AI call; HEX values are validated server-side and saved palettes live in the project's `palettes` list.
- Room geometry and material quantities are pure functions in features/interior/budget.ts (tested); the budget page only collects input, so maths stays verifiable.
- RoomMatch's cost criterion is computed server-side from sheet prices via `costStatus`; the AI judges only colour, style and size, so it cannot misstate affordability.
- Journal articles are static data in features/studio/journal.ts, listed at /journal and opened at /journal/$slug (separate route files, no layout).
