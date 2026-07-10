# Issue Tracker: BUILD_STATUS.md / Epic Map

This repo does not use GitHub Issues, GitLab Issues, or a `.scratch/` ticket queue. Work is planned upfront as a fixed set of stories, tracked in two files:

- **`docs/design/07-epic-map.md`** — the source of truth for what stories exist, grouped by epic, each with acceptance criteria.
- **`BUILD_STATUS.md`** — the live status of those stories: a table of `# | Story | Status | Plan | Commit`, using ⬜ not started / 🔄 in progress / ✅ done / ⚠ blocked. It also has an "off-epic ledger" for any change that wasn't a planned story.

## When a skill says "publish to the issue tracker"

There generally isn't a separate ticket to create — the story already exists as a row in `BUILD_STATUS.md`, sourced from `docs/design/07-epic-map.md`. If a plan is written for a story, it goes in `docs/plans/` and gets linked from the `Plan` column.

## When a skill says "fetch the relevant ticket"

Read the story's row in `BUILD_STATUS.md`, then its full definition (acceptance criteria, scope) in `docs/design/07-epic-map.md`.

## Marking work done

Update the story's row in `BUILD_STATUS.md` (status + commit) as part of the definition of done — this is not optional, per `CLAUDE.md`'s operating loop. Any change that wasn't a planned story gets a line in the off-epic ledger instead of a story row.

## No external intake

This repo has no GitHub/GitLab remote-issue workflow and no PR-as-request-surface. `/triage` has no queue to pull from unless you start filing ad-hoc bug reports or feature requests outside the planned stories — see `docs/agents/triage-labels.md`.
