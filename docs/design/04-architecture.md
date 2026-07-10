# 04 · Architecture & ADRs `[PRODUCTION DEPTH for the bones; ADRs accrete]`

**Architect's question:** *What are the major pieces, how do they fit, and what assumption makes each choice correct?*

---

## Architecture overview

Single deployable **Next.js (TypeScript) full-stack app** — no separate backend service.

**Layers (top to bottom):**
1. **Presentation** — React Server/Client Components under `app/`, one route group per role surface (Staff clock-in view + own calendar, Manager review queue + org calendar, Owner equivalent), plus shared login.
2. **Request boundary** — Server Actions / Route Handlers under `app/**/actions.ts` or `app/api/`. Every entry point here checks the session (via Auth.js) and role **before** calling into domain logic. Never trusts client-supplied identity (e.g., a `staffId` in a request body) for scoping — the acting Account is always derived from the server-side session.
3. **Domain/service layer** — `lib/domain/` — the Attendance Entry state machine, invariant enforcement (overlap checks, auto-close logic, late/early-out computation), Working Hours evaluation. This is where Artifact 02's invariants are actually enforced in code, independent of any specific route.
4. **Data access layer** — `lib/db/` — Prisma client + repository-style query functions. No raw Prisma calls from the domain layer's business logic directly embedded in route handlers — domain logic calls repository functions, not the Prisma client directly, so invariant enforcement isn't bypassable by a route that forgets to call it.

**Module boundaries:** the domain layer must not import anything from `app/` (no upward dependency). The data access layer must not contain business rules (no invariant checks in Prisma queries) — invariants live in the domain layer, which then persists through the data layer.

## Tech-stack choices

- **Next.js 14+ (App Router), TypeScript** — full-stack in one codebase; React for the UI; Server Actions remove the need for a hand-rolled REST layer for most interactions.
- **PostgreSQL** — relational integrity fits the domain (overlap checks, audit-log foreign keys, entry↔account↔config relationships); not a document-store fit.
- **Prisma** — TypeScript-native ORM, built-in migrations, matches the stack.
- **Auth.js (NextAuth) with Credentials provider** — email/password, bcrypt-hashed, session via secure HTTP-only cookies. No SSO/OAuth requirement exists today (Artifact 01 non-goals), so that complexity is not added.

## Cross-cutting concerns

- **Auth.** Every Server Action / Route Handler checks the Auth.js session first; role (Owner/Manager/Staff) is read from the session, never from client input. Role-based visibility (Artifact 02 invariant 7) is enforced in the data access layer's query scoping, not just hidden in the UI — a Manager's query for attendance data is scoped server-side to "all Staff," never trusting a client-passed filter.
- **Errors & logging contract.** Domain-layer invariant violations throw typed domain errors (not generic exceptions); the request boundary catches them and converts to the API error envelope (defined in Artifact 05). No error is swallowed silently — an unhandled exception at the request boundary is a 500 with a logged stack trace, never a silently-empty success response. Logging is structured (JSON) to stdout, consumable by Vercel's log pipeline — no separate logging infrastructure at this scale.
- **Configuration.** Environment variables for DB connection string and the Auth.js secret; `.env.local` for local dev (not committed), Vercel/Neon project env vars in production.
- **Integrations.** None (explicit non-goal, Artifact 01 — clean slate, no external system integration in v1).

## Deployment & environments

- **Local.** Docker Compose runs the full stack — Postgres, a one-shot migration step, and the Next.js app itself (multi-stage `Dockerfile`, standalone output) — so `docker compose up` is a single command from clean checkout to running app. `npm run dev` against the same Docker Postgres remains available for the tighter host-side dev loop (hot reload, faster iteration); the containerized app is for a from-scratch environment check and onboarding, not the primary edit loop. Same Postgres engine as every hosted environment (Neon), so schema/behavior parity holds without needing to develop against a hosted service. A feature branch (`feature/<name>`) is built and first verified here — nothing reaches a hosted environment until it works locally.
- **`dev` (integration/preview).** A persistent git branch that feature branches squash-merge into. Vercel tracks `dev` as a standing branch deployment (not a one-off PR preview), backed by its own Neon branch. That Neon branch is ephemeral by design — reset and reseeded (via the Story 1 seed script) on every push to `dev` — so `dev` only ever answers "does this combination of in-flight features actually build and run"; it never accumulates state worth relying on.
- **`preprod` (release verification).** A persistent git branch, updated only by cherry-picking specific verified commits out of `dev` — not everything in `dev` is release-ready, so promotion to `preprod` is a deliberate selection, not automatic. Its Neon branch is reset from production (Neon's reset-from-parent) immediately before each release cycle begins, so it's a genuinely pristine copy of prod's schema and data at verification time — this is where migrations and behavior get checked against production-shaped state before anything reaches real users.
- **`main` (production).** **Vercel** hosts the Next.js app; **Neon** hosts Postgres — the only environment holding real attendance/payroll-adjacent data. Promoted from `preprod` once verified.
- **Promotion path.** `feature/*` → squash-merge → `dev` (fresh ephemeral DB every push) → cherry-pick verified commits → `preprod` (DB reset from prod before each release cycle) → verify → promote → `main` (push triggers a Vercel build and `prisma migrate deploy` against Neon prod, before the new app version receives traffic).
- The walking skeleton (MVP) deploys to Vercel + Neon from day one — not just at the end — so the architecture is validated against real deployment, not assumed.

---

## ADR-001: Full-stack Next.js instead of a separate backend service

- **Context.** Team chose Node.js backend + React/Next.js frontend; Next.js itself already runs on Node and can serve both roles.
- **Decision.** One Next.js app serves both the UI and the backend logic (Server Actions/Route Handlers). No standalone Express/Fastify service.
- **Alternatives rejected.** Separate Node/Express backend + separate Next.js frontend as two deployed services — rejected because it adds deployment/coordination overhead (two services, two deploy pipelines, CORS) with no benefit at this scale (tens of users, single tenant).
- **Assumption that makes this right.** The app stays small enough that a single deployable unit is sufficient — no need to scale frontend and backend independently.
- **What would invalidate it.** If the backend needs to scale independently of the frontend, or a non-web client (native mobile, third-party integration) needs the same backend logic without the Next.js UI attached.

## ADR-002: PostgreSQL + Prisma as the persistence layer

- **Context.** The domain has real relational invariants (no overlapping entries, audit-log referential integrity, entry↔account↔config relationships).
- **Decision.** PostgreSQL via Prisma ORM.
- **Alternatives rejected.** A document store (e.g., MongoDB) — rejected because enforcing "no overlapping time ranges per staff" and referential integrity for the audit trail is native to a relational DB and awkward in a document model.
- **Assumption that makes this right.** Data stays relational in shape; no need for flexible/schema-less documents.
- **What would invalidate it.** A future requirement for wildly varying per-entity schemas (unlikely given the domain model's stability).

## ADR-003: Auth.js Credentials-based session auth

- **Context.** Need account-based login for three roles; no SSO/OAuth requirement exists.
- **Decision.** Auth.js with the Credentials provider — email/password, bcrypt-hashed, secure HTTP-only cookie sessions.
- **Alternatives rejected.** JWT-in-localStorage — rejected due to XSS exposure risk with no offsetting benefit at this scale. Third-party OAuth (Google, etc.) — rejected because no such requirement exists and it would add an external dependency for no current need.
- **Assumption that makes this right.** All accounts are provisioned internally (Owner/Manager creates Staff/Manager accounts) — no need for self-service social sign-up.
- **What would invalidate it.** A future requirement for SSO (e.g., Google Workspace login) or self-service sign-up.

## ADR-004: Local Docker Postgres for dev, Neon for production

- **Context.** Need a dev→prod path that doesn't drift in behavior.
- **Decision.** Local dev runs Postgres in Docker; production runs Neon (managed Postgres). Same engine both places.
- **Alternatives rejected.** Developing directly against a shared Neon dev branch — rejected in favor of a fully local, offline-capable dev loop; Docker Postgres is simple enough at this scale not to need a hosted dev database.
- **Assumption that makes this right.** Postgres behavior is consistent enough between local Docker and Neon's managed Postgres that schema/query behavior transfers directly.
- **What would invalidate it.** Any Neon-specific behavior (e.g., connection pooling quirks) that can't be reproduced locally and causes prod-only bugs — would justify adding a Neon dev branch to the loop.

## ADR-005: No tenant boundary in the data model

- **Context.** Single-tenant system (Artifact 03).
- **Decision.** No `tenant_id`, no per-tenant scoping anywhere in the schema or queries.
- **Alternatives rejected.** Building in a `tenant_id` column now "just in case" — rejected as premature; Artifact 03 already names the full rework this becomes if/when a second client appears, and building a half-tenant model now (a column with no real isolation behind it) would be worse than either fully single-tenant or fully multi-tenant — it gives false confidence without real isolation.
- **Assumption that makes this right.** A second client organization is not imminent; when it materializes, the tenancy rework is scoped and deliberate (Artifact 03's trigger).
- **What would invalidate it.** A second client organization signing on — triggers Artifact 03's rewrite before any shared-code work begins.

## ADR-006: Persistent `dev` and `preprod` environments ahead of production

- **Context.** ADR-004 chose fully-local dev (Docker Postgres) with no hosted dev environment, judging it unnecessary complexity at this scale. That held while there was no working app to demo. Once real feature work starts, Artifact 01's actual premise — a hypothesis to validate with the Owners/Managers/Staff who'll use this daily — creates a concrete need: stakeholders verifying a change, and migrations getting checked against production-shaped data, before either ever touches real attendance records.
- **Decision.** Two additional persistent, deployed environments beyond local and production: `dev` (an ephemeral integration/preview environment — feature branches squash-merge in, its Neon branch resets and reseeds on every push) and `preprod` (a release-verification environment — updated only by cherry-picking specific commits out of `dev`, its Neon branch reset from production immediately before each release cycle so it's a genuinely faithful copy of prod at verification time). Promotion is `feature → dev → (cherry-pick) → preprod → main`.
- **Alternatives rejected.** Relying solely on Vercel's automatic per-PR preview deployments (with an ephemeral per-PR Neon branch) instead of a persistent `dev`/`preprod` pair — rejected because it can't give a stable environment for repeated stakeholder UAT (a new URL/DB per PR loses continuity) and can't provide a genuinely production-shaped verification target the way a periodically-reset copy of prod can. A single combined dev+preprod environment — rejected because it conflates two different questions ("does this work combined with other in-flight work" vs. "does this survive production-shaped data"), which is exactly the distinction that makes cherry-picking into a curated release candidate useful.
- **Assumption that makes this right.** The team is small and disciplined enough to manage cherry-pick-based promotion by hand — no automated release-train tooling is being built to enforce this workflow, matching the MVP/POC dial-setting (`06b-engineering-decisions.md`).
- **What would invalidate it.** Growing past the point where manual cherry-picking is trustworthy (frequent merge conflicts, drift between `dev` and `main` nobody can reason about) — would justify automating promotion or reconsidering a simpler linear flow.
- **Supersedes.** ADR-004's rejection of a shared/hosted dev environment — reopened for a concrete reason (UAT + migration verification against production-shaped data), not carried-over habit.
