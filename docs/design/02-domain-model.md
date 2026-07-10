# 02 · Domain Model `[PRODUCTION DEPTH]`

**Architect's question:** *What are the true entities, what are the rules that must always hold, and where are the consistency boundaries?*

---

## Glossary

- **Account** — a user of the system, with exactly one role: Owner, Manager, or Staff.
- **Attendance Entry** — one clock-in + clock-out work session belonging to one Staff account.
- **Working Hours config** — the expected start/end time for a role, used to compute late / early-out flags.
- **Flag** — a state marking an Attendance Entry as needing review, either system-generated (missing clock-out) or Manager/Owner-generated (manual review request).
- **Business date** — the calendar date an entry belongs to, derived from its clock-in timestamp interpreted in the staff member's local (IANA) timezone.

## High-level flow (the journey)

**Staff:** Log in → Clock In (entry created, `Open`) → Clock Out (entry → `Completed`, late/early-out flag computed and stored) → view own calendar. If an entry is flagged (auto or by a Manager/Owner): edit the entry with corrected values (entry → `PendingApproval`) → await Manager/Owner decision.

**Manager:** Log in → view all Staff attendance (org-wide) → flag any Staff entry for review with a reason → review Staff-submitted corrections in the approval queue → approve (entry → `Completed`) or reject with reason (entry → `Flagged`, staff edits again) → set Working Hours config for a role.

**Owner:** Same as Manager, but scoped over both Staff and Manager attendance. Also sets Working Hours config.

## Entities

- **Account** — id, name, email, role (Owner / Manager / Staff), IANA timezone, credentials. *Represents a user with a fixed role.*
- **Attendance Entry** — id, account id (Owner, Manager, or Staff), clock-in (UTC), clock-out (UTC, nullable while `Open`), business date, status, late/early-out flag (stored, computed at clock-out or approval time; only ever set for Staff-role entries). *Represents one work session.*
- **Attendance Entry Audit Log** — id, entry id, actor account id, action (flagged / edited / approved / rejected / auto-flagged), previous value → new value, reason, timestamp. Append-only. *Immutable record of every change on an entry.*
- **Working Hours config** — id, role, expected start time, expected end time, set-by account id, updated at. *Defines the expected hours used to evaluate Staff entries.*

## Aggregates

- **Attendance Entry** (root) — its **Audit Log is inside the same consistency boundary**: every state transition writes an audit record in the same transaction. An entry and its full history are always consistent together.
- **Account** (root) — standalone.
- **Working Hours config** (root) — standalone; referenced by Attendance Entry at evaluation time, not embedded.

## Invariants

1. An Account cannot have two open (not-yet-clocked-out) entries at once — applies to any role.
2. Entries for the same Account must not overlap in time.
3. Clock-out timestamp must be after clock-in timestamp.
4. An entry is anchored to the business date (the owning Account's local timezone) of its clock-in.
5. An entry not manually closed by the end of its business day is auto-closed at the day boundary and flagged `needs review`. Auto-generated clock-out times are never treated as final without an approved correction.
6. Only Staff-role entries are evaluated against a Working Hours config for late/early-out flags; Owner/Manager are exempt from that enforcement — this is the "more flexibility" the hierarchy affords them. This system's clock-in/out feature is built for Staff; Owner/Manager use of it (if any) is optional and out of MVP scope (see Artifact 07).
7. **Visibility:** Manager can view all Staff attendance org-wide, but not other Managers' or the Owner's attendance. Owner can view all Staff and all Manager attendance.
8. All timestamps are stored in UTC; each Account has an assigned IANA timezone used for local display and business-day boundaries — correct under DST by construction.
9. Attendance Entries are never edited directly — only through Flag → owning Account edits → PendingApproval → approve/reject.
10. Every state transition on an entry produces a corresponding Audit Log record in the same transaction.
11. Flag/approve authority follows the visibility hierarchy (invariant 7), **with one exception: Owners and Managers self-approve corrections to their own entries** — no external oversight applies to their own attendance, consistent with invariant 6's "more flexibility." For Staff entries: a Manager can flag/approve; an Owner can flag/approve.
12. Late/early-out flags are computed and stored at clock-out (or at approval, for corrected entries) using the Working Hours config in effect at that time — never retroactively recalculated if the config changes later.
13. Auto-close-at-day-boundary applies to all roles (data-integrity rule — no entry stays open indefinitely). The late/early-out enforcement exemption for Owner/Manager affects only the flag calculation, not entry closure.

## State machine — Attendance Entry

**States:** `Open`, `Completed`, `Flagged`, `PendingApproval`

**Transitions:**
- `Open` → `Completed` — staff clocks out normally
- `Open` → `Flagged` — auto-flagged at day boundary if not closed (reason: missing clock-out)
- `Completed` → `Flagged` — a Manager/Owner manually flags it for review
- `Flagged` → `PendingApproval` — the owning Staff member submits a correction
- `PendingApproval` → `Completed` — Manager/Owner approves
- `PendingApproval` → `Flagged` — Manager/Owner rejects (with reason); staff edits again

**Illegal transitions (explicitly disallowed):** `Completed` → `PendingApproval` directly (must go through `Flagged` first); any transition that skips writing an Audit Log record (invariant 10); any edit performed by an actor other than the entry's owning Staff member while `Flagged` (invariant 9).
