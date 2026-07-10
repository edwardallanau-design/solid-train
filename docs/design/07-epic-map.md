# 07 · Epic Map `[MVP-THIN — MVP epic detailed, rest are placeholders]`

**Architect's question:** *What is the whole territory, and what is the smallest slice of it that tests the idea?*

---

## MVP epic: Core Attendance Capture & Visibility

**Validates the hypothesis** (Artifact 01): that Staff, Managers, and Owners will adopt structured clock-in/out + calendar visibility in place of the email→spreadsheet process, producing attendance data reliable enough to cut down payroll-prep effort. Scoped to **Staff attendance** — the feature this system exists for (Artifact 02, invariant 6) — with Manager/Owner oversight. Owner/Manager *self*-tracking is a backlog nice-to-have (see below), not required to test the hypothesis.

### Story 1 — Account creation & role-based login/logout

**Context anchor.** Epic: Core Attendance Capture & Visibility · Bounded context: Auth & Accounts · Follow patterns in `04-architecture.md` (layered ownership) and `06b-engineering-decisions.md` §8 (authorization placement).
**Vertical slice.** An Owner can create a Manager or Staff account (name, email, password, role, IANA timezone); a Manager can create a Staff account only. Owner/Manager can also reset a Manager/Staff account's password (same authorization matrix as creation) and view a list of accounts within their visibility scope. Any account can log in with email/password and log out, landing on a minimal per-role placeholder route (`/staff`, `/manager`, `/owner`) that proves the session/redirect machinery works ahead of the real feature UI (Stories 3/5/6). The first Owner account(s) are bootstrapped via a one-time seed script run outside the normal request boundary — Owner accounts are never created through the app itself.
**Acceptance criteria.**
- AC-1: Owner creates an account with role Manager or Staff (never Owner — Owner accounts only ever come from the seed script) + IANA timezone; that account can then log in and land on its role's placeholder route.
- AC-2: Manager creates a Staff account; Manager cannot create an Owner or Manager account (server-enforced, not just hidden in the UI).
- AC-3: Staff cannot create any account (server-enforced).
- AC-4: Valid credentials establish a session; invalid credentials are rejected with a generic error (no user enumeration). Email is globally unique across all roles; creating an account with a taken email is rejected with `CONFLICT`. Brute-force/rate-limiting on login is explicitly out of scope for MVP (accepted gap at this scale).
- AC-5: Logout destroys the session; protected routes redirect to login afterward. Sessions are JWT-based (Auth.js Credentials-provider constraint) — logout clears the cookie but does not server-side-revoke the token before its expiry.
- AC-6: Owner resets a Manager or Staff account's password; Manager resets a Staff account's password only — server-enforced identically to creation rights. The resetter sets the new password directly, same as creation.
- AC-7: Owner/Manager can view a list of accounts scoped to what they can create/reset (Owner sees Manager + Staff, not other Owners; Manager sees Staff only) — supports AC-2/AC-6, no attendance data involved.
**Scope boundary — do NOT touch.** Working Hours config, Attendance Entry, calendar UI. Also explicitly deferred: account deactivation/offboarding (see Backlog), Owner account creation through the app (seed-script only), any password-reset delivery mechanism beyond the resetter typing the value directly (no email/SMS integration — none exists per Artifact 01 non-goals).
**Fits one window?** Yes.

### Story 2 — Working Hours configuration (Staff role)

**Context anchor.** Epic: Core Attendance Capture & Visibility · Bounded context: Working Hours · depends on Story 1. Follow patterns in `02-domain-model.md` (Working Hours config entity).
**Vertical slice.** Owner or Manager sets the expected start/end time for the Staff role.
**Acceptance criteria.**
- AC-1: Owner or Manager sets Staff-role expected start/end time.
- AC-2: The config can be updated later; per invariant 12, changing it never retroactively recomputes already-stored flags.
- AC-3: A Staff account attempting to set the config is forbidden (server-enforced).
**Scope boundary — do NOT touch.** Owner/Manager-role configs (unused per invariant 6 — do not build UI for them), Attendance Entry, flag computation logic itself (that's Story 3).
**Fits one window?** Yes.

### Story 3 — Staff clock in / clock out

**Context anchor.** Epic: Core Attendance Capture & Visibility · Bounded context: Attendance Capture · depends on Story 1 (accounts) and Story 2 (config, for flag computation — if no config exists yet, clock-out still succeeds and the flag is left unevaluated/null; this does not block clocking in/out).
**Vertical slice.** A logged-in Staff member clocks in (creates an `Open` entry, UTC timestamp, business date derived from their timezone) and later clocks out (`Completed`, late/early-out flag computed against the Staff Working Hours config in effect at that moment and stored).
**Acceptance criteria.**
- AC-1: Staff with no open entry can clock in; the entry's business date matches their local timezone's calendar date at clock-in.
- AC-2: Staff with an already-open entry cannot clock in again — rejected with `CONFLICT` (invariant 1).
- AC-3: Staff can clock out an open entry; the entry transitions to `Completed`.
- AC-4: On clock-out, a late/early-out flag is computed against the current Staff Working Hours config (or left null if none is configured) and stored on the entry — never recomputed later if the config changes (invariant 12).
- AC-5: This action is Staff-only for MVP; Manager/Owner accounts do not see a clock-in/out control (Owner/Manager self-tracking is backlog, not MVP — see below).
**Scope boundary — do NOT touch.** Auto-close logic (Story 4), calendar UI (Story 5), flag/edit/approve workflow (Story 6).
**Fits one window?** Yes.

### Story 4 — Auto-close and flag missing clock-outs

**Context anchor.** Epic: Core Attendance Capture & Visibility · Bounded context: Attendance Capture · depends on Story 3.
**Vertical slice.** An `Open` entry not closed by the end of its business day (in the owning account's local timezone) is auto-closed at the day boundary and transitions to `Flagged` with reason "missing clock-out"; an Audit Log record is written for the transition.
**Acceptance criteria.**
- AC-1: An entry still `Open` after its business day ends is auto-closed and flagged `needs review` (invariant 5).
- AC-2: The auto-generated clock-out time is stored but never treated as final worked hours — no late/early-out flag is computed off it (that only happens once the entry is corrected and approved).
- AC-3: An Audit Log record captures the auto-flag event (actor: system, action: `auto-flagged`).
**Scope boundary — do NOT touch.** The Staff-driven edit/approve UI (Story 6) — this story only produces the `Flagged` state; resolving it is out of scope here. Note for the design-scan: this story must decide the mechanical trigger (e.g., a Vercel Cron job checking for stale `Open` entries vs. lazy evaluation on read) — this is a `mechanical` implementation choice, not a `NEEDS OWNER` one, since either satisfies the invariant.
**Fits one window?** Yes.

### Story 5 — Calendar views

**Context anchor.** Epic: Core Attendance Capture & Visibility · Bounded context: Calendar/Visibility · depends on Story 1 (roles), Story 3 (entries exist), Story 4 (flags exist).
**Vertical slice.** Staff sees a calendar of their own entries (status + late/early flag per day). Manager sees a calendar/list of all Staff entries org-wide. Owner sees all Staff and Manager entries.
**Acceptance criteria.**
- AC-1: Staff viewing the calendar sees only their own entries.
- AC-2: Manager viewing the calendar sees all Staff entries, but not other Managers' or the Owner's (invariant 7) — enforced server-side in the query layer, not just hidden in the UI.
- AC-3: Owner viewing the calendar sees all Staff and Manager entries.
- AC-4: The view is date-range scoped (e.g., a month at a time), per `05-api-conventions.md`'s pagination strategy.
**Scope boundary — do NOT touch.** The flag/edit/approve workflow itself (Story 6) — this story only displays state, including a `Flagged` badge; resolving a flag happens elsewhere.
**Fits one window?** Yes.

### Story 6 — Flag, correct, and approve workflow

**Context anchor.** Epic: Core Attendance Capture & Visibility · Bounded context: Attendance Review · depends on Story 4 (auto-flag exists) and Story 5 (visibility, so Managers can find entries to flag).
**Vertical slice.** A Manager/Owner can manually flag a Staff `Completed` entry for review with a reason. The owning Staff member edits a `Flagged` entry, submitting it to `PendingApproval`. A Manager/Owner approves (→ `Completed`, flag recomputed per invariant 12) or rejects with a reason (→ `Flagged`, staff edits again). Every transition writes an Audit Log record in the same transaction (invariant 10).
**Acceptance criteria.**
- AC-1: Manager/Owner can flag any Staff `Completed` entry within their visibility scope, with a required reason.
- AC-2: Only the entry's owning Staff member can submit an edit while it is `Flagged` — enforced server-side (invariant 9).
- AC-3: Submitting an edit moves the entry to `PendingApproval`.
- AC-4: Manager/Owner approves a `PendingApproval` entry → `Completed`, late/early-out flag recomputed against the current config.
- AC-5: Manager/Owner rejects with a reason → entry returns to `Flagged`; the reason is visible to the Staff member.
- AC-6: Every flag/edit/approve/reject action produces an Audit Log record (actor, action, old→new value, reason, timestamp) in the same transaction as the state change.
**Scope boundary — do NOT touch.** Owner/Manager self-approval of their own entries (only relevant once Owner/Manager self-tracking exists, backlog) — this story implements the Staff-entry flow only.
**Fits one window?** Yes — if the approve/reject UI grows complex, split into "submit correction" and "review queue" as two stories.

---

## Backlog epics (placeholders)

- **Owner/Manager self-attendance tracking** — let Owner/Manager optionally clock in/out for themselves, with self-approval on any flagged entry (invariant 11's exception) and no late/early-out enforcement (invariant 6). Deferred because it's optional usage of a feature built for Staff, not required to validate the hypothesis.
- **Leave & absence tracking** — integrate planned leave/absence into the attendance record (Artifact 00/01 non-goal, v1).
- **Payroll export / reporting** — structured export of approved attendance data to support (external, still out-of-scope) payroll preparation.
- **Multi-tenant support** — tenant isolation rework for a second client organization (triggers `03-tenancy-model.md`'s deferred rewrite).
- **Native mobile app** — dedicated mobile experience beyond the responsive web app.
- **Scheduling** — planned shift assignment, compared against actual attendance (Artifact 00/01 non-goal, v1).
- **Nested management hierarchy** — arbitrary-depth org chart beyond the fixed 3 roles (Artifact 00 Area 2's deferred extension).
- **Account deactivation/offboarding** — disable or remove an Account when someone leaves the organization; no `active`/`disabled` state exists on Account today, and Story 1 has no admin action for it. Deferred because Story 1 ships with a fixed, small set of known accounts and no urgent offboarding need yet; raised during Story 1's design-scan (see `BUILD_STATUS.md`).

## Rough sequence / dependencies

Story 1 (Accounts/Auth) blocks everything. Story 2 (Working Hours) and the start of Story 3 (Clock in/out) can proceed in parallel once Story 1 lands — clock-in doesn't need config; clock-out's flag computation degrades gracefully (null flag) if config isn't set yet. Story 4 (auto-close) depends on Story 3. Story 5 (calendar) depends on Story 3 + Story 4. Story 6 (flag/edit/approve) depends on Story 4 + Story 5.

```
1 (Accounts/Auth)
 ├─→ 2 (Working Hours) ─┐
 └─→ 3 (Clock in/out) ──┴─→ 4 (Auto-close/flag) ─→ 5 (Calendar) ─→ 6 (Flag/edit/approve)
```
