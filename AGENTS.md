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

## Project architecture
- Keep this demo front-end-only, with strict TypeScript and @/ imports for local modules; no data services, authentication, analytics or external calls.
- Shared navigation and safety notice live in the root AppShell; each requested URL has its own TanStack route so direct links work.
- Keep domain, data and content for the user's supplied source files; never fabricate business logic or patient records.
- Theme tokens and locally installed Atkinson Hyperlegible live in src/styles.css; no dark mode or remote font requests.
- src/domain, src/data and src/content are the user's tested files and are read-only; screens call their functions (rules through store.update) and never copy a rule into a component, so behaviour has one source.
- Times shown come from useNow (src/hooks/use-now.ts) and src/lib/format.ts (UK format, 24-hour, local time), so every screen agrees.
- Quick-win runs play through the shared player in src/components/run-player.tsx, and each run works out its result once when it starts and keeps it in state, so nothing is recalculated on a render or clock tick.
- Role settings (roles, pick-up per queue, field access) live in src/lib/permissions.ts, which writes them into QUEUE_INFO and HOME_QUEUE so the supplied rules stay the only place a pick-up is decided; `Role` is a plain string so admins can add roles.
- Form fields take their edit / read only / not visible state from the nearest FieldScope (src/components/form-fields.tsx), keyed by screen and label in src/lib/permission-fields.ts; a new form field needs an entry there.
- The starting referrals come from the hub List extract (src/data/hubList.rows.ts, written by script from the user's CSV; never hand-edit rows) through seedReferrals in src/data/hubList.ts, which shifts dates to the clock and adds only the walkthrough patient and one valid-NHS-number demo patient; the data stays bundled in the browser with no database.
- P2 capacity is worked out in src/lib/p2-capacity.ts from the P2 tracker extract (src/data/p2Tracker.rows.ts, written by script from the user's workbook; never hand-edit rows); the page shows no figure the tracker does not hold.
