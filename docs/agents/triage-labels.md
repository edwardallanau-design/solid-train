# Triage Labels

The skills speak in terms of five canonical triage roles. This repo has no external issue intake (see `docs/agents/issue-tracker.md`), so these are recorded as defaults and currently unused.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ----------------------------------------- |
| `needs-triage`              | `needs-triage`        | Maintainer needs to evaluate this issue   |
| `needs-info`                | `needs-info`          | Waiting on reporter for more information  |
| `ready-for-agent`           | `ready-for-agent`     | Fully specified, ready for an AFK agent   |
| `ready-for-human`           | `ready-for-human`     | Requires human implementation             |
| `wontfix`                   | `wontfix`             | Will not be actioned                      |

If you start filing ad-hoc bugs/requests outside the planned stories in `BUILD_STATUS.md` (e.g. as files under `.scratch/`), edit the right-hand column to match whatever vocabulary you actually use, and update `docs/agents/issue-tracker.md` to describe where those live.
