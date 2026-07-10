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

- **Dev.** Local Docker Compose running a local Postgres container; Next.js dev server runs directly on the host against it. Same Postgres engine as production (Neon), so schema/behavior parity holds without needing to develop against a hosted service.
- **Prod.** **Vercel** hosts the Next.js app; **Neon** hosts Postgres.
- **Promotion path.** Push to the main branch → Vercel builds and deploys → `prisma migrate deploy` runs against Neon as part of the deploy step, before the new app version receives traffic.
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
