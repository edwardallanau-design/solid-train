# BUILD_STATUS — Digital Attendance System

**What this is.** The live map of what's built. On session start: read this, then verify against the code — code wins, flag mismatches.

**Source-of-truth index.** Design artifacts → `docs/design/` (`00`–`07`), plus `CLAUDE.md` and `VALIDATION_GATE.md` at the repo root. Story plans → `docs/plans/` (created when a story's plan is written). Commit history → `git log`.

## Story table

*(derived from `docs/design/07-epic-map.md`, MVP epic "Core Attendance Capture & Visibility")*

| # | Story | Status | Plan | Commit |
|---|-------|--------|------|--------|
| 1 | Account creation & role-based login/logout | ✅ done (4/4 tickets) | [story-1-accounts-auth.md](docs/plans/story-1-accounts-auth.md) | c420f9e (T1), c19e6c6 (T2-4) |
| 2 | Working Hours configuration (Staff role) | ⬜ not started | — | — |
| 3 | Staff clock in / clock out | ⬜ not started | — | — |
| 4 | Auto-close and flag missing clock-outs | ⬜ not started | — | — |
| 5 | Calendar views | ⬜ not started | — | — |
| 6 | Flag, correct, and approve workflow | ⬜ not started | — | — |

**Key.** ⬜ not started · 🔄 in progress · ✅ done · ⚠ blocked

## Off-epic ledger

*(starts empty; grows during the build)*

| Date | Change | Why it wasn't a story | Commit |
|------|--------|------------------------|--------|
| 2026-07-10 | Dockerized the app for local dev (`Dockerfile`, `app`/`migrate` services in `docker-compose.yml`, `output: "standalone"`) | Dev-convenience infra, not a product feature. Local-only per ADR-004 (`04-architecture.md`) — Vercel/Neon remain the deployed target, unchanged | 6be8af3 |
