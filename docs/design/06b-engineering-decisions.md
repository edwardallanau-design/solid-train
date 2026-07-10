# Engineering Decisions — Digital Attendance System

**Dial setting: MVP/POC (collapsed).** Build mode is Product (Artifact 01), but this is the MVP slice — the one-way doors (domain model, tenancy, core architecture) are already at production depth; the code-contract choices below are deliberately collapsed and will thicken post-validation per the playbook's scale path.

---

## 1. Stack

- **Backend:** TypeScript, Next.js (App Router) Server Actions + Route Handlers, Prisma ORM, PostgreSQL.
- **Frontend:** Next.js (App Router), TypeScript, React, Tailwind CSS for styling (a two-way door — swappable without domain impact).
- **Infra / deploy:** Docker (local Postgres for dev), Vercel (app hosting), Neon (managed Postgres, production).

## 2. Layer names — *Instantiates P1*

- **Boundary (transport):** Server Actions (`app/**/actions.ts`) and Route Handlers (`app/api/**`, if/when needed).
- **Logic (business rules):** domain services in `lib/domain/*` (the Attendance Entry state machine, invariant enforcement, Working Hours evaluation).
- **Persistence (storage):** repositories in `lib/db/repositories/*`, wrapping the Prisma client. No business rules here.
- **Cross-cutting:** `lib/errors.ts` (domain error types), `lib/auth.ts` (session/role helpers).

## 3. Exception taxonomy — *Instantiates P2*

- **Root type:** `DomainError` (base class, unchecked).
- **Category parents → result code:** `NotFoundError` → `NOT_FOUND` · `ValidationError` → `INVALID_INPUT` · `ConflictError` → `CONFLICT` (e.g. overlapping entry, already-open entry) · `ForbiddenError` → `FORBIDDEN` (role/ownership violation, e.g. editing an entry you don't own).
- **Naming convention:** `{Entity}{Condition}Error` — e.g. `EntryOverlapError`, `EntryNotOwnerError`, `InvalidTransitionError`.
- **Single handler location:** a shared `withActionHandler` wrapper (`lib/actions.ts`) that every Server Action is defined through. It catches `DomainError` subclasses and maps to the `ActionResult` error shape (Artifact 05); anything uncaught is logged as `INTERNAL_ERROR` and never leaks its raw form to the client.

## 4. Logging format — *Instantiates P3*

- **Format + transport:** structured JSON lines to stdout, consumed by Vercel's log pipeline. No dedicated logging infrastructure at this scale.
- **Context fields:** actor account id, operation name, entity id — attached once by `withActionHandler`, not re-attached by leaf code.
- **Per-call fields:** success → operation + entity id + actor id, at info level. Rejection (a caught `DomainError`) → error code + actor id, at warning level. Uncaught failure → full error detail, at error level, only in the single handler.
- **Severity convention:** the domain layer logs nothing directly; `withActionHandler` owns all logging, so no event is logged twice.
- **Never logged:** passwords, session tokens, full request payloads.

## 5. API contract — *Instantiates P5*

Full shape defined in `05-api-conventions.md` — this section is a pointer plus the concrete error type. Success/error envelope: `ActionResult<T>` (Artifact 05). Error codes are the `DomainError` subclass names' mapped codes from Section 3 above. No second envelope shape exists anywhere in the app.

## 6. Boundary gateway & shared types — *Instantiates P6 / P7*

- **Outbound wrapper:** none required — no external system calls exist (Artifact 01 non-goals: no integrations). Internal boundary crossings (React component → Server Action) are already typed end-to-end by Next.js/TypeScript; `withActionHandler` (Section 3) is the single chokepoint for error translation on every Server Action.
- **Cross-cutting handled in the wrapper:** session/role resolution, error translation, logging (all in `withActionHandler` and `lib/auth.ts`) — never re-implemented per action.
- **Shared types location:** `lib/types.ts` for domain DTOs; Prisma-generated types for persistence shapes. No inline-declared response shapes in components or actions.

## 7. Test stack — *Instantiates P8*

- **Logic-layer unit (domain rules):** Vitest, covering the Attendance Entry state machine and invariant enforcement (Artifact 02) directly — no DB involved.
- **Integration (contract / boundary / authz / isolation):** Vitest against a real Postgres via Docker — covers repository queries, visibility scoping (invariant 7), and the flag/edit/approve workflow end-to-end through the Server Action layer.
- **Boundary-call unit:** skipped — there is no external wrapper to test (Section 6); Server Action shape is covered by integration tests instead.
- **End-to-end:** Playwright, one happy-path per story — e.g. Staff logs in → clocks in → clocks out → sees entry on calendar; Manager flags an entry → Staff corrects it → Manager approves. No exhaustive role-matrix retesting at this layer (that's integration's job).

## 8. Authorization placement & roles

- **Authority-check location:** a single `requireRole(...)` / `requireSession()` helper (`lib/auth.ts`), called as the first line of every Server Action / Route Handler.
- **Hard rule:** confirmed — no inline role or ownership checks anywhere in the domain or persistence layers. Visibility scoping (invariant 7) is enforced in the repository query layer, driven by the session-derived role, never by a client-supplied filter.
- **Role set:** Owner, Manager, Staff (Artifact 00/01/02). Scope: Staff sees only their own attendance; Manager sees all Staff attendance (not other Managers'/Owner's); Owner sees all Staff and Manager attendance.

## 9. Pointers

- **Tenancy / isolation:** single-tenant, no isolation model → `03-tenancy-model.md`.
- **Architecture topology & module boundary rules:** → `04-architecture.md`.
- **Domain model & invariants:** → `02-domain-model.md`.
