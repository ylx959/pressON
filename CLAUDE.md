# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

Press On is a web app that applies the Eisenhower matrix plus deadlines to tell users "what is most worth doing now", growing into projects and team collaboration. Current build: a **no-login Guest MVP** — all data in browser IndexedDB behind ports, so a real backend/auth can replace storage without touching domain logic or UI.

- **UI language is English** (user decision, overrides earlier zh-TW decisions). Strings live in `apps/web/src/i18n/en.ts`. Docs (spec, plans, design, decisions) stay in Traditional Chinese.
- **Implement directly in the main session** — the user asked not to delegate to subagents.

## Commands

pnpm workspace, Node ≥ 24 (`.nvmrc`). Run from the repo root.

```sh
pnpm install
pnpm dev                 # Next dev server → http://localhost:3000 (/ redirects to /app/overview)
pnpm build
pnpm typecheck           # tsc in every package
pnpm lint                # ESLint, --max-warnings=0
pnpm lint:deps           # dependency-cruiser layer rules
pnpm test                # Vitest in every package
pnpm --filter @press-on/domain test -- time   # single package / test-name pattern
pnpm e2e                 # Playwright (builds + starts on :3100; needs `pnpm --filter @press-on/web exec playwright install chromium` once)
docker compose up --build web                 # prod image → :3000 (Dockerfile = Next standalone); not yet verified
```

## Architecture

Layering is enforced by `tooling/dependency-cruiser.cjs` and ESLint — run `pnpm lint:deps && pnpm lint` after touching imports.

- `packages/domain` — pure TS: Task state machine, priority-v1 ranking, time/zone math, schedule conflicts. No clock, randomness, browser APIs, or React (`Date.now`, `new Date()`, `Math.random`, `window`, `crypto` are lint errors). Time and IDs are injected.
- `packages/application` — use cases; defines the two seams: `PressOnClient` (UI ↔ app) and `Repositories`/`UnitOfWork` (use cases ↔ storage).
- `packages/adapter-local` — Dexie/IndexedDB implementation of the storage seam.
- `packages/design-tokens/tokens.css` — the **only** copy of design tokens; web imports `@press-on/design-tokens/tokens.css` and maps them in `globals.css` `@theme inline`. Never copy it into `apps/web`.
- `apps/web` — Next.js App Router. Talks to data only via `PressOnClient`; only `src/composition/` may import adapters. App routes live under `/app/...`; `/` is reserved for a future marketing page (temporary redirect in `next.config.ts`).
- Future backend: TypeScript `apps/api` in this monorepo reusing domain + application (user decision); not part of the Guest MVP.

## Source of truth (priority order)

spec (`docs/spec/press-on-product-spec.md`, incl. §20.0 Phase 0 guest exemptions) > `docs/decisions/2026-11-28-gate-0.md` (§11 = user decisions) > `docs/plans/2026-11-28-guest-mvp.md` (scope/behaviour/data, task list with test cases) > `docs/design/` (visuals/copy). `docs/architecture/architecture.md` has full type signatures; `docs/GLOSSARY.md` has domain terms.

## Rules that are easy to get wrong

- Persisted times are UTC ISO strings with ms + `Z`; display in the account timezone. All-day due date = next local midnight (exclusive).
- IDs are UUIDv7; every mutable entity has `version` (optimistic lock → `VERSION_CONFLICT`); 30-day soft delete via `deleted_at`; audit entries are written in the same transaction as the change. Only "clear local data" bypasses soft delete/audit.
- The system never changes a Task's quadrant or moves/cancels scheduled blocks without user confirmation. No drag-and-drop in the MVP; only shortcut is `N`.
- Status buttons come from `allowedActions`; `not_started → completed` is allowed.
- No `@dnd-kit`, `motion`, Turborepo/Nx, or global store. UI deps: shadcn/ui (Radix), `lucide-react`, `sonner`, `react-day-picker`.

## Visual style

Miro-like minimalism + the user's reference image (structure) + savee.com (material): pure-neutral grays, black only for "now" and primary actions, electric blue `#3E46FF` only for focus/links/selection, pastel colors only on content (quadrants), 1px inset rings instead of shadows. **Subtle corners** like the user's `~/Developer/Resite/web`: 6px controls, 8px cards/menus, 12px panels/modals, 14px app frame only; fully round only for avatars, dots, count badges — no pill buttons. Specs: `docs/design/design-system.md` (§15 = Tailwind token mapping), `docs/design/pages.md`.
