# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

Press On is a Web App (planning stage) that applies the Eisenhower matrix (四象限) plus deadlines to tell users "what is most worth doing now", growing into projects and team collaboration. **There is no application code, build system, or test setup yet** — the tech stack is still undecided. Update this file with real commands once a stack is scaffolded.

Product docs are written in Traditional Chinese; keep new docs in Traditional Chinese.

## Source of truth

- `docs/spec/press-on-product-spec.md` — confirmed product decisions. Do not silently contradict it; propose changes in a separate review doc and flag items that need a product (CEO) decision. Section 8 lists what is still undefined.
- `docs/spec/spec-review-*.md` — spec review notes (proposals, not yet accepted).
- `docs/plans/YYYY-MM-DD-<topic>.md` — implementation plans with tasks tagged by owning role.
- `docs/design/` — design system, tokens (`tokens.css`), page specs, static mockups.

## Architectural rules from the spec (apply to any code written)

- Core domain logic (Task, quadrants, recommendation ranking, Project, Schedule, etc.) is owned in-house; all external managed services (auth, DB, storage, email, realtime) are accessed only through Adapter/Service interfaces — the domain must not depend on vendor data shapes.
- Authorization is enforced server-side; hiding UI is never authorization. Project is the permission boundary for `Team` content (roles Owner/Editor/Viewer); `Individual` content is visible only to its creator.
- Times stored in UTC, displayed in the account's timezone. Immutable IDs; `created_at`/`updated_at`/`created_by`; `active`/`archived`; 30-day soft delete; listed changes go to an Audit Log; ordinary updates use version checks.
- `Task` (has quadrant + completion) and `CalendarEvent` (fixed time block, no quadrant) are distinct types; scheduling a Task does not duplicate it. The system never changes a Task's quadrant on its own — it asks, and logs the change.

## Current direction

- **Architecture first:** `docs/architecture/architecture.md` must be written and approved before any product code is written. Approval = the `ceo` agent's review: once `ceo` approves plans/architecture/design, implementation starts directly without waiting for the user (the user still sees the CEO's summary).

- First build is a **no-login Guest MVP**: data in browser storage behind a Repository interface so a real backend/auth can replace it without touching domain logic.
- Visual style: Miro-like minimalism closely following the user's reference (white rounded panels, frosted sidebar, black pill buttons, pastel category cards, thin-line icons). Corners are **subtle**, matching the user's `~/Developer/Resite/web` project: ~6px controls (buttons, chips, inputs, nav items), ~8px cards/menus, ~12px panels/modals; fully round only for avatars, status dots and count badges — no pill-shaped buttons.
- A marketing/landing page is planned for later, **not now**; keep `/` free for it (app under `/app/...`).

## Agent team

Project subagents live in `.claude/agents/`: `ceo` (scope/priorities/decisions), `planner` (spec → plans, domain model), `frontend-designer` (design system, design review), `frontend-engineer`, `backend-engineer`, `executer` (carries out approved plans with verification). Subagents cannot spawn other subagents, so the main session dispatches plan tasks to each role.
