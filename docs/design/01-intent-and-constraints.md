# 01 · Intent & Constraints `[ALWAYS FIRST — declares the build mode]`

**Architect's question:** *Why am I building this, for whom, under what limits — and what does "done" mean for that reason?*

---

**Build mode.** Product

**Why this exists (success condition).**

> Hypothesis: *We believe the organization's Owners, Managers, and Staff will adopt this system for daily attendance tracking because it replaces the error-prone email→spreadsheet process and reduces the manual effort currently spent preparing payroll from that data.*

Kill criteria → committed at the validation gate (playbook §6) → see `../../VALIDATION_GATE.md`.

**Actors.**
- **Owner** — top of hierarchy (currently 2). Primary stakeholder/payer.
- **Manager** — middle tier (currently 2). Sets Working Hours config; views all Staff attendance org-wide; cannot view other Managers' or the Owner's attendance.
- **Staff** — clocks in/out (currently 5). Subject to Working Hours enforcement (late / early-out flags).

**Non-goals.**
- Payroll processing (this system produces attendance data only).
- Scheduling / advance shift assignment.
- Leave / absence tracking (future integration, not v1).
- Nested / arbitrary-depth management hierarchy (fixed 3 roles only, for now).
- Multi-tenancy / multiple organizations (for now — single client only).
- Native mobile app (web app only, responsive to mobile screen sizes).
- Historical data import/migration.

---

**— Product mode only —**

**Who pays / primary user.** Owners are the primary stakeholders/payers. Staff and Managers are the primary day-to-day users (clock in/out, oversight respectively).

**Scale assumptions.** ~2 Owners, 2 Managers, 5 Staff today. Organization is small and expected to **stay roughly this size** — no significant growth planned. Order-of-magnitude "tens of users" for the foreseeable future.

**NFRs.**
- **Availability.** Should be up at all times; brief downtime is acceptable only during planned deployments — no other scheduled downtime windows.
- **Latency.** No special requirement — standard web response times (sub-second) are sufficient. No real-time/high-frequency interaction beyond clock-in/out button presses and calendar viewing.
- **Consistency.** Strong consistency required for clock-in/out actions — no double clock-ins, no lost writes (per Artifact 00 invariants 1–3).
- **Compliance.** None identified at this time — no PH/AU labor-law recordkeeping requirement currently in scope.
