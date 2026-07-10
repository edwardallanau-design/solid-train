# 05 · API Conventions `[MVP-THIN]`

**Architect's question:** *What rules will every endpoint obey, so I never re-decide them per feature?*

---

**Primary interaction style.** Server Actions (Next.js), not a hand-rolled REST API — most mutations (clock in, clock out, flag entry, edit entry, approve, reject, set working hours) are Server Actions called directly from Server/Client Components. Route Handlers (`app/api/**`) are used only where a plain HTTP endpoint is genuinely needed (none identified yet for MVP — no external consumers exist per Artifact 01's non-goals). If one is added later, it follows the conventions below.

**Server Action return shape (the "error envelope" for this app).**
```ts
type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } }
```
Domain-layer invariant violations (Artifact 02) are caught at the request boundary (Artifact 04) and mapped to a stable `error.code` (e.g., `ENTRY_OVERLAP`, `ALREADY_OPEN`, `NOT_ENTRY_OWNER`, `INVALID_TRANSITION`) — never a raw stack trace or generic message to the client.

**Route Handler status codes (if/when used).** Standard REST semantics: `GET` → 200 (empty array for empty collections, never 404 for "no results"), `POST` (create) → 201, mutating actions on an existing resource → 200, `DELETE` → 204 regardless of prior existence. Auth failures → 401 (no session) / 403 (wrong role).

**Pagination.** Not offset/limit — the calendar and review-queue views are date-range scoped (e.g., a month or week window as a query parameter), matching how the domain is actually consumed. At this scale (5 Staff, 2 Managers) collection sizes never justify generic pagination.

**Auth scheme.** Session-based via Auth.js (Artifact 04) — no separate API tokens or API keys. Every Server Action/Route Handler re-derives the acting Account from the session; never accepts an identity claim from the request body.

**Naming.** Server Actions are verb-named after the domain operation (`clockIn`, `clockOut`, `flagEntry`, `submitCorrection`, `approveEntry`, `rejectEntry`, `setWorkingHours`) — not CRUD-generic (`createEntry`/`updateEntry`), because the domain's state machine (Artifact 02) makes "update" ambiguous (which transition?). If a Route Handler is added, it follows REST resource naming (`/api/attendance-entries`, plural nouns).

**Versioning.** None — deferred. Single internal client (this app's own frontend), no external consumers to version against.
