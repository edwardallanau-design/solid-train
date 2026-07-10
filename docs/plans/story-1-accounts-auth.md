# Plan: Story 1 — Account creation & role-based login/logout

Source: `docs/design/07-epic-map.md` Story 1 (AC-1 through AC-7). Broken into four tracer-bullet tickets, sequenced by blocking edges. Work the **frontier**: any ticket whose blockers are all done. This chain is linear — top to bottom.

## Decision ledger

Per `CLAUDE.md`'s design-scan requirement — every design decision Story 1 requires, resolved before implementation starts. No `NEEDS OWNER` rows remain; the ones that started that way were resolved during a grilling session and are marked accordingly.

| # | Decision | Origin |
|---|----------|--------|
| 1 | First Owner(s) bootstrapped via a one-time seed script, run outside the normal request boundary — never created through the app | owner-decided |
| 2 | Account creation: creator (Owner/Manager) types the new account's password directly — no forced-change flag | owner-decided |
| 3 | Password reset (AC-6): Owner resets Manager/Staff, Manager resets Staff only — same authorization matrix as creation; resetter types the new password directly | owner-decided |
| 4 | Email is the login credential (ADR-003, settled-upstream); global uniqueness across all roles; `EmailAlreadyExistsError`→`CONFLICT` on collision | owner-decided (uniqueness scope), settled-upstream (email as credential) |
| 5 | Session strategy: JWT (Auth.js Credentials-provider constraint — database sessions unsupported), 7-day expiry, stateless logout = cookie-clear only, no server-side revocation | mechanical (constraint) + owner-decided (expiry, accepted trade-off) |
| 6 | Password minimum length: 8 characters, no complexity rules, `ValidationError`→`INVALID_INPUT` | owner-decided |
| 7 | IANA timezone: dropdown sourced from `Intl.supportedValuesOf('timeZone')`, server-revalidated against the same list | owner-decided |
| 8 | Brute-force/rate-limiting on login: explicitly out of scope for MVP — named accepted gap, not a silent omission | owner-decided |
| 9 | Account list/directory (AC-7) required to support AC-2 (dedup) and AC-6 (picking a reset target — typing an email by hand doesn't work in practice); visibility mirrors the creation/reset matrix (Owner sees Manager+Staff, Manager sees Staff only) | owner-decided |
| 10 | Owner-creates-Owner: out of scope for Story 1 by design — only the seed script produces Owners; Owner's account list excludes other Owners | owner-decided |
| 11 | Account deactivation/offboarding: deferred to backlog (`07-epic-map.md` backlog list updated) | owner-decided (deferred) |
| 12 | Post-login landing: minimal per-role placeholder route (`/staff`, `/manager`, `/owner`) — gives Story 1 its own e2e happy path without touching Story 3/5/6 UI | owner-decided |
| 13 | Admin-action logging (creation, reset) already covered by existing structured-logging infra (`06b` §4, `withActionHandler`) — no new Account-level audit entity needed | settled-upstream (verified, not a new decision) |

Also `settled-upstream`, unchanged: Auth.js/Credentials/bcrypt (ADR-003); `requireRole`/`requireSession` as the sole auth chokepoint (`06b` §8); `ActionResult<T>` envelope (Artifact 05); Server Action verb-naming convention; no tenant scoping (ADR-005); test-stack depth — Vitest unit+integration, one Playwright e2e per story (`06b` §7).

---

## Ticket 1 — Auth core: schema, seed, login/logout

**What to build:** The Account schema exists and is migrated. A one-time seed script creates the organization's first Owner account(s) directly against the database, outside the normal request boundary. That Owner can log in with email/password — a session is established via Auth.js (JWT strategy, ~7-day expiry) — and lands on a role-specific placeholder route (`/owner`) that proves the session/redirect machinery works ahead of any real feature UI. Logging out clears the session cookie and protected routes redirect back to login. Invalid credentials are rejected with a generic error that does not reveal whether the email exists.

**Blocked by:** None — can start immediately.

- [x] Account table (id, name, email, role, IANA timezone, password hash) migrated
- [x] Seed script creates the first Owner(s), run outside the app's request boundary
- [x] Valid credentials establish a session; invalid credentials get a generic, non-enumerating error (AC-4, partial)
- [x] Login redirects to the account's role-specific placeholder route (`/staff`, `/manager`, `/owner`)
- [x] Logout destroys the session (clears the cookie); protected routes redirect to login afterward (AC-5)
- [x] Session is JWT-based, ~7-day expiry, no server-side revocation on logout (accepted trade-off)

## Ticket 2 — Account creation (Owner→Manager/Staff, Manager→Staff)

**What to build:** A logged-in Owner can create a Manager or Staff account (name, email, password, IANA timezone); a logged-in Manager can create a Staff account only. Either role attempting to create outside their allowed matrix (Manager creating Owner/Manager, Staff creating anything) is rejected server-side, not just hidden in the UI. The new account's email must be unique across every role in the system. Demoable end-to-end: a logged-in Owner creates a Manager, and that new Manager can immediately log in with the credentials just set — closing the loop back to Ticket 1's login flow.

**Blocked by:** Ticket 1 (needs the Account schema and session/role helpers).

- [x] Owner creates a Manager or Staff account; Owner-creates-Owner is not offered/rejected (AC-1)
- [x] Manager creates a Staff account; Manager creating Owner/Manager is rejected server-side (AC-2)
- [x] Staff cannot create any account — server-enforced (AC-3)
- [x] Email uniqueness enforced globally across all roles; collision rejected with `CONFLICT` (`AccountEmailExistsError`)
- [x] Password minimum length (8 characters) enforced server-side; violation rejected with `INVALID_INPUT`
- [x] IANA timezone selected from `Intl.supportedValuesOf('timeZone')`, re-validated server-side
- [x] A newly created account can log in immediately with the password set at creation

## Ticket 3 — Account list/directory

**What to build:** A logged-in Owner can view a list of Manager and Staff accounts (not other Owners). A logged-in Manager can view a list of Staff accounts only. This is read-only, scoped server-side to the same visibility matrix already governing creation — it exists to support Ticket 2 (avoiding duplicate creation) and Ticket 4 (picking a password-reset target), not as a general reporting feature.

**Blocked by:** Ticket 2 (needs multiple accounts and the established authorization matrix to scope against).

- [x] Owner's account list shows Manager + Staff accounts, excludes other Owners (AC-7)
- [x] Manager's account list shows Staff accounts only (AC-7)
- [x] Staff has no access to any account list — server-enforced

## Ticket 4 — Password reset

**What to build:** A logged-in Owner can reset a Manager or Staff account's password, selecting the target from the account list (Ticket 3). A logged-in Manager can reset a Staff account's password only, same selection mechanism. The resetter types the new password directly (same model as creation, same 8-character minimum) — no email/SMS delivery, since no such integration exists per Artifact 01's non-goals.

**Blocked by:** Ticket 3 (the reset flow needs the account list to pick a target — typing a target's email by hand doesn't hold up in practice).

- [x] Owner resets a Manager or Staff account's password (AC-6)
- [x] Manager resets a Staff account's password only — server-enforced identically to creation rights (AC-6)
- [x] Target account is selected from the account list (Ticket 3), not typed free-form
- [x] New password is typed directly by the resetter, minimum 8 characters, same validation as creation
