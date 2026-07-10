# CLAUDE.md — Digital Attendance System

**Operating loop.** Pull story from `BUILD_STATUS.md` → load referenced context-package docs → **design-scan** (open the plan with the decision ledger; a `NEEDS OWNER` row stops for input) → implement the vertical slice → test against the ACs → **update `BUILD_STATUS.md`** → stop.

**Design-scan — before any implementation.** The implementation plan must **open** with a decision ledger enumerating every design decision the story requires, each marked `settled-upstream` (already decided in artifacts 00–06), `mechanical` (an obvious extension of an existing pattern — no real choice), or `NEEDS OWNER` (genuinely open — undefined in the specs). A `NEEDS OWNER` row **blocks**: surface it and get a decision before writing code.

**Context-package index.** *(all under `docs/design/`)*
- Requirements → `docs/design/00-requirements-brief.md`
- Intent & constraints → `docs/design/01-intent-and-constraints.md`
- Domain model → `docs/design/02-domain-model.md`
- Tenancy → `docs/design/03-tenancy-model.md`
- Architecture/ADRs → `docs/design/04-architecture.md`
- API conventions → `docs/design/05-api-conventions.md`
- Engineering principles (stack-neutral, reused) → `docs/design/06a-engineering-principles.md`
- Engineering decisions (this system) → `docs/design/06b-engineering-decisions.md`
- Epic map / stories → `docs/design/07-epic-map.md`
- Validation gate (kill criteria) → `VALIDATION_GATE.md` *(root — living, not reference)*

**State — always maintain.** `BUILD_STATUS.md`. Every story that lands updates its row (status + commit); every change that wasn't a planned story gets a line in the off-epic ledger. This is part of the definition of done, never optional.

**Stop rules (ask before doing).**
- Touching Attendance Entry invariants or the state machine (`docs/design/02-domain-model.md`) — these are one-way doors.
- Any change to auth/session logic (`docs/design/06b-engineering-decisions.md` §8) — role checks are centralized on purpose; don't add an inline check anywhere else.
- Running a Prisma migration against Neon (production) — dev/local migrations are fine, prod migrations get a confirm first.
- Deleting any Attendance Entry or Audit Log record — the audit trail must stay append-only (invariant 10). If data is wrong, it gets corrected through the Flag → edit → approve workflow, never deleted.
- Any work implying multi-tenancy (a `tenant_id`, per-org scoping) — this triggers `docs/design/03-tenancy-model.md`'s deferred rewrite; don't start it opportunistically inside an unrelated story.
- Adding a dependency/integration not already named in `docs/design/04-architecture.md` — non-goals (Artifact 01) exclude external integrations for now.

**Definition of done.** Design-scan done (no unresolved `NEEDS OWNER`) · tests pass at the depth set in `docs/design/06b-engineering-decisions.md` §7 · ACs met · scope boundary respected (per the story in `docs/design/07-epic-map.md`) · no out-of-scope files touched · `BUILD_STATUS.md` updated.

**Gotchas.**
- Attendance Entry belongs to **any** Account (Owner/Manager/Staff), not just Staff — but the MVP's clock-in/out *feature* is Staff-only (Story 3 in `docs/design/07-epic-map.md`); Owner/Manager self-tracking is backlog. Don't conflate "the domain model allows it" with "the MVP builds it."
- Owner/Manager entries are exempt from late/early-out enforcement (invariant 6) **and** self-approve their own flagged entries (invariant 11's exception) — no external reviewer needed for their own records. This only matters once the backlog "Owner/Manager self-attendance tracking" epic is built.
- All timestamps stored UTC; every Account carries an IANA timezone. Never compute "business date" or "late/early" in server-local time — always via the owning Account's timezone.
- Late/early-out flags are computed once (at clock-out or approval) and stored — never recalculated retroactively if Working Hours config changes later (invariant 12).

## Agent skills

### Issue tracker

Issues/stories are not tracked externally — this repo builds from a fixed spec via `BUILD_STATUS.md`'s story table and `docs/design/07-epic-map.md`. See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical five-role vocabulary recorded but currently unused — no external issue intake channel exists for this repo. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context repo, but domain knowledge lives in `docs/design/00-07` rather than `CONTEXT.md`/`docs/adr/`. See `docs/agents/domain.md`.
