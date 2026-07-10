# 00 · Requirements Brief `[FRONT DOOR — precedes Artifact 01]`

**Architect's question:** *What did we agree we're building, and is every one-way-door decision settled enough to start designing?*

---

## 1. Problem & why-now → *feeds Artifact 01*

**Problem.** Staff attendance is currently captured via email and manually transcribed into a spreadsheet. This process is slow and error-prone, with no reliable audit trail — no single source of truth for who was present when.

**Why now.** Producing payroll from this attendance data takes significant manual effort because of the transcription/reconciliation work required. Fixing attendance capture directly reduces that downstream cost.

**Resolution.** ✅ Agreed

> Shape: **Leakage** — attendance data exists but the capture process loses accuracy and time on the way to being usable.

---

## 2. Actors → *feeds Artifact 01 + the domain (02) + authorization (04)* · **one-way door**

**Actors.** Three fixed roles, flat hierarchy:
- **Owner** — top of hierarchy. Currently 2 owners (role, not a singleton).
- **Manager** — middle tier. Sets Working Hours config, views all Staff attendance org-wide. Cannot view other Managers' or the Owner's attendance.
- **Staff** — clocks in/out. Subject to Working Hours enforcement (late / early-out flags).

No nested manager-over-manager hierarchy for now — consciously deferred; accepted as a possible future rework rather than designed for today.

**Resolution.** ✅ Agreed

---

## 3. Core domain objects & the journey → *feeds Artifact 02*

**Core objects.**
- **Account** — a user with a role (Owner / Manager / Staff).
- **Attendance Entry** — one clock-in + one clock-out per work session, belongs to exactly one Account (Owner, Manager, or Staff — though the feature is built for Staff; Owner/Manager use is optional, see Artifact 07).
- **Working Hours config** — one per role (Owner, Manager, Staff), settable by Owner or Manager. Defines expected start/end time used to flag Staff entries as late / early-out. Owner and Manager roles are **exempt** from this enforcement (more flexibility).

**The journey.** Staff logs in → clicks Clock In (timestamp recorded) → works → clicks Clock Out (timestamp recorded) → entry marked complete → compared against the Staff member's Working Hours config → flagged on-time / late / early-out → visible on the calendar to the Staff member and to Managers/Owners per the visibility rules in Section 4.

No scheduling of shifts in advance — only actual attendance is recorded. No leave/absence tracking yet (explicit future integration, deferred).

**Resolution.** ✅ Agreed

---

## 4. The rules that must never break — invariants → *feeds Artifact 02*

1. A Staff account cannot have two open (not-yet-clocked-out) Attendance Entries at once.
2. Entries for the same staff member must not overlap in time.
3. Clock-out timestamp must be after clock-in timestamp.
4. An entry is anchored to the calendar date (in the staff member's local timezone) of its clock-in.
5. An entry not manually closed by the end of its business day is **auto-closed at the day boundary and flagged "needs review."** Auto-generated clock-out times are never treated as final worked hours without Manager/Owner confirmation. (Rationale: no night shifts are expected, so an entry still open past day's end almost certainly means a missed clock-out, not a legitimate overnight shift — auto-closing without flagging would fabricate hours; leaving it open indefinitely would break invariant 1 and pollute the calendar.)
6. Only Staff-role entries are evaluated against a Working Hours config for late/early-out flags; Owner/Manager entries are exempt.
7. **Visibility:** Manager can view all Staff attendance org-wide, but **not** other Managers' or the Owner's attendance. Owner can view all Staff and all Manager attendance.
8. All timestamps are stored in UTC. Each Staff account has an assigned IANA timezone (e.g. `Asia/Manila`, `Australia/Sydney`) used to compute local display time and local business-day boundaries — this makes DST transitions correct by construction (via the IANA tz database) rather than by manual offset tracking.

**Resolution.** ✅ Agreed

---

## 5. One-or-many / scale / tenancy → *feeds Artifact 03* · **the big one-way door**

**Scale.** Currently ~2 Owners, 2 Managers, 5 Staff. Order-of-magnitude "tens of users" for the foreseeable future — not a performance/indexing concern at MVP.

**Tenancy.** **Single-tenant** — this system serves one specific organization only (with Staff split across PH and AU timezones, but still one org). Multi-tenancy (serving additional client organizations with isolated data) is explicitly deferred. This is a knowing trade-off: adding tenant isolation later means retrofitting a tenant boundary through the data model and every query — accepted as a future rework if/when a second client materializes, not designed for now.

**Resolution.** ✅ Agreed

---

## 6. Constraints & non-goals → *feeds Artifact 01 + Artifact 04*

**Hard constraints.**
- No regulatory/labor-law recordkeeping requirement identified for PH/AU at this time.
- No integration requirement with existing systems — clean slate, no migration of historical spreadsheet/email data.
- No hard deadline.
- Platform: web app only, responsive to mobile screen sizes (not a native mobile app).

**Non-goals (explicit).**
- Payroll processing (this system produces attendance data only; payroll itself is a separate, out-of-scope process).
- Scheduling / advance shift assignment.
- Leave / absence tracking (future integration, not v1).
- Nested / arbitrary-depth management hierarchy (fixed 3 roles only, for now).
- Multi-tenancy / multiple organizations (for now).
- Native mobile app.
- Historical data import/migration.

**Resolution.** ✅ Agreed

---

## Success / validation → *not decided here*

**Kill criteria →** to be committed at the validation gate (playbook §6), not here. Pointer only.

---

## Handoff gate — may we start designing?

| Area | Feeds | One-way door? | Resolution |
|------|-------|:---:|:---:|
| Problem & why-now | Artifact 01 | | ✅ Agreed |
| Actors | 01 + 02 + 04 | **yes** | ✅ Agreed |
| Domain objects & journey | Artifact 02 | | ✅ Agreed |
| Invariants | Artifact 02 | | ✅ Agreed |
| Tenancy / scale | Artifact 03 | **yes** | ✅ Agreed |
| Constraints & non-goals | 01 + 04 | | ✅ Agreed |

**Gate: PASSED.** All one-way-door areas Agreed → proceed to Artifact 01.
