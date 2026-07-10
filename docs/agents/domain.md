# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

This repo has no `CONTEXT.md` / `CONTEXT-MAP.md` / `docs/adr/`. Instead it has an established, richer context package under `docs/design/`, referenced directly by `CLAUDE.md`'s operating loop.

## Before exploring, read these

- **`docs/design/02-domain-model.md`** — the domain model / glossary equivalent of `CONTEXT.md`.
- **`docs/design/04-architecture.md`** and **`docs/design/06b-engineering-decisions.md`** — the ADR equivalent: architectural decisions and system-specific engineering decisions.
- **`docs/design/01-intent-and-constraints.md`** and **`docs/design/03-tenancy-model.md`** — constraints and tenancy context worth checking before proposing changes with wide blast radius.
- **`docs/design/06a-engineering-principles.md`** — stack-neutral engineering principles reused across projects (not specific to this domain, but binding).

Don't create `CONTEXT.md`, `CONTEXT-MAP.md`, or `docs/adr/` for this repo — `docs/design/` is the established convention here.

## Use the glossary's vocabulary

When your output names a domain concept (issue title, refactor proposal, hypothesis, test name), use the term as defined in `docs/design/02-domain-model.md`. Don't drift to synonyms.

If the concept you need isn't in the domain model yet, that's a signal — either you're inventing language the project doesn't use (reconsider) or there's a real gap worth raising explicitly (this repo has no `/domain-modeling` lazy-creation flow for `docs/design/`, so gaps should be flagged to the user rather than silently filled).

## Flag decision conflicts

If your output contradicts an existing decision in `docs/design/04-architecture.md` or `06b-engineering-decisions.md`, surface it explicitly rather than silently overriding — e.g. "Contradicts the decision in 06b §8 on centralized auth checks — but worth reopening because…"

Also respect `CLAUDE.md`'s stop rules: several categories of change (attendance state machine, auth/session logic, tenancy, prod migrations, deleting audit records) require explicit confirmation before proceeding, regardless of what a skill's default flow would otherwise do.
