# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

Press On is a web app that applies the Eisenhower matrix plus deadlines to tell users "what is most worth doing now", growing into projects and team collaboration. Current build: a **no-login Guest MVP** — all data lives in browser IndexedDB behind repository interfaces, so Supabase can replace storage later without touching domain logic or UI.

- **UI language is English.** Docs (spec, plans, design, decisions) stay in Traditional Chinese.
- **Implement directly in the main session** — the user asked not to delegate to subagents (the project's custom agents were removed).
- Pages: Overview (`/overview`, views `?view=next|quadrant|all`), Projects (`/projects`, `/projects/[id]`), Calendar (`/calendar`, week view), Workshop (`/workshop` board list — list/grid, filters, rename, duplicate, move to project, delete; `/workshop/[id]` canvas is still a **scaffold**), Analytics, Settings. `/` redirects to `/overview` and is reserved for a future marketing page. What each page should do and what is still missing: `docs/views/`.

## Commands

Single Next.js app, pnpm, Node 24 (`devEngines` downloads it if the local Node differs — dependency-cruiser refuses Node 25). Run from the repo root.

```sh
pnpm install
pnpm dev                 # http://localhost:3000
pnpm build
pnpm typecheck           # next typegen + tsc
pnpm lint                # ESLint, --max-warnings=0
pnpm lint:deps           # dependency-cruiser layer rules
pnpm test                # Vitest (unit + IndexedDB via fake-indexeddb)
pnpm exec vitest run src/server/algorithms/priority.test.ts   # single file
pnpm e2e                 # Playwright: builds, serves on :3100 (first time: pnpm exec playwright install chromium)
docker compose up --build web   # prod image on :3000 (STANDALONE=1 build); not yet verified end to end
```

## Layout and layering

```
src/app/<route>/page.tsx      routing only — imports one view
src/views/<page>.tsx          one file per page (overview, project, calendar, workshop, analytics, settings)
src/components/global/        used across pages: shell (AppShell, Sidebar, TopBar, nav), UI primitives, TaskEditor, TaskRow
src/components/<page>/        used by one page only (overview/, projects/, calendar/, workshop/, analytics/, settings/)
src/features/tasks/           shared task logic for UI: formatting, useTaskActions, suggestions
src/hooks/                    useData (query + refetch on any write), useNow
src/server/domain/            pure rules: task state machine, project, schedule, quadrant, errors
src/server/algorithms/        pure: priority-v1 ranking, analytics summary
src/server/services/          use cases (optimistic lock, audit in same unit of work, soft delete)
src/server/repositories/      repository interfaces + in-memory UnitOfWork for tests
src/lib/local-db/             Dexie/IndexedDB UnitOfWork (snapshot → run in memory → commit in one transaction)
src/lib/data-client.ts        composition root: the only way UI reaches data; notifies subscribers after writes
src/types/, src/utils/        entity types (snake_case fields), time-zone math (Intl, no deps), cn()
```

Enforced by `tooling/dependency-cruiser.cjs` + ESLint: `server/` has no React/Next; `server/algorithms` and `server/domain` cannot read the clock, randomness or storage (`now` and IDs are injected); `server/services` reach storage only through repository interfaces; UI (`app`, `views`, `components`, `features`, `hooks`) reaches data only via `lib/data-client.ts`. When Supabase lands: add `src/lib/supabase/` repos + `src/app/api/*` routes calling the same services, and point `data-client` at them.

## Source of truth (priority order)

spec (`docs/specs/press-on-product-spec.md`, incl. §20.0 Phase 0 guest exemptions) > `docs/decisions/2026-11-28-gate-0.md` (§11 = user decisions; a historical record — its file paths and monorepo layout are outdated, its decisions still apply) > `docs/views/` (per-page spec, status and TODOs) > `docs/design/design-system.md` (look, tokens, copy).

Other docs: `docs/architecture/architecture.md` (current layering, services, domain rules), `docs/GLOSSARY.md` (terms). The Guest MVP plan, spec review, `pages.md`, mockup and design research were deleted once done — find them in git history if needed.

## Keeping docs current

- `docs/views/<page>.md` mirrors `src/views/<page>.tsx`; each feature is marked ✅ done / ◐ partial or differs from spec / ☐ not started, followed by a TODO checklist tagged **MVP**, **MVP (M2)**, **後續** (needs login/backend/team) or **決策** (needs a user decision). Cross-page items (shell, TaskEditor, history records) live in `docs/views/README.md`.
- When you change a page, update its status marks and tick or remove TODOs in the same change. When a whole doc's work is finished, delete it rather than leaving it stale.

## Rules that are easy to get wrong

- Persisted times are UTC ISO strings with ms + `Z`; display in the account time zone. All-day due date = next local midnight (exclusive).
- Every mutable entity has `version`; stale writes throw `VERSION_CONFLICT`. Audit entries are written in the same unit of work as the change. Only "Clear local data" bypasses soft delete/audit.
- priority-v1 (spec §11.2 + importance factor 0.4 for not-important quadrants) is deterministic and will be frozen once released — changes need `priority-v2`.
- The system never changes a quadrant or moves/cancels scheduled blocks on its own: `planBlock` returns `needsConfirmation` for conflicts/over-estimate; future blocks are only *offered* for cancellation. Blocks that already ended can't be created (`BLOCK_IN_PAST`). No drag-and-drop of content (tasks, blocks, quadrants); the only pointer drag is resizing the sidebar edge. Only shortcut is `N`.
- Every delete uses `DeleteButton` (trash icon → click expands to a red "Delete" → second click deletes); no separate confirm dialog. Exception: Settings › Clear local data keeps its two-step dialog.
- Status buttons come from `allowedActions`; they apply immediately (not on "Save"). `not_started → completed` is allowed.
- No `@dnd-kit`, `motion`, or global store. UI deps: `lucide-react`, `sonner`, `geist`.

## Visual style

Full-bleed web layout like savee.com / miro.com — sidebar edge to edge, flat header with a hairline, no framed app-in-a-card. Pure-neutral grays, black only for "now" and primary actions, electric blue only for focus/links/selection, pastel colors only on content (quadrants; events use striped sky). 1px inset rings instead of shadows. **Subtle corners** (like the user's `~/Developer/Resite/web`): 6px controls, 8px cards/menus, 12px panels/dialogs; fully round only for dots and badges; avatars are rounded squares — no pill buttons. Tokens: `src/app/tokens.css` (mapped to Tailwind in `globals.css`); specs in `docs/design/`.
