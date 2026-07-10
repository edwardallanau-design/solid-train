# Validation Gate — Digital Attendance System

Kill criteria, committed **before** building (per `SYSTEM_DESIGN_PLAYBOOK.md` §6), so the gate is a decision, not a feeling. `01-intent-and-constraints.md` carries only a pointer to this file.

---

## Kill criteria (committed 2026-07-10, before the MVP epic is built)

**By one month after deployment**, over that one-month window of mandatory Staff usage:

- **Primary.** Of all Staff clock-in/out entries recorded that month, at least **90%** are `Completed` cleanly — no auto-flag for a missing clock-out, no manual correction required. Below 90% → the capture mechanism has a structural problem (UI friction, wrong working-hours assumptions, unclear process) and needs redesign before re-testing — not abandonment of the approach.
- **Floor.** If a majority of entries require correction within the *first week* of deployment, don't wait for the full month — that's an immediate signal something is structurally wrong (e.g., Staff can't find/use the clock-in control, or the working-hours config doesn't match real shift patterns).
- **Qualitative.** At month's end, Owner/Manager confirms payroll prep took meaningfully less manual effort using the captured (and corrected) attendance data directly, versus reconstructing it from email — this is the actual "why now" from `00-requirements-brief.md`, and clean data with no time savings would mean the hypothesis only partly held.

## Outcomes

- **Go** — ≥90% clean entries and payroll prep is meaningfully faster → keep pulling backlog stories (`07-epic-map.md`) against the same foundation, signal-driven.
- **Pivot** — clean-entry rate is below 90% but the domain model isn't the problem (e.g., a UI/workflow fix would close the gap) → fix the capture mechanism, re-measure over the next month. The domain model (`02-domain-model.md`) was built on invariants, not the throwaway UI, so this doesn't require rework of the foundation.
- **Kill** — first-week floor is breached, or the qualitative check fails badly even with clean data → stop, reassess before investing further.

## Measured result (fill in at the gate)

**Date measured.** `<...>`
**Clean-entry rate.** `<...>` %
**First-week check.** `<pass / fail>`
**Qualitative (Owner/Manager payroll-prep feedback).** `<...>`
**Decision.** `<Go / Pivot / Kill>`
