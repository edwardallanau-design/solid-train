# 03 · Tenancy & Isolation Model `[PRODUCTION DEPTH]`

**Architect's question:** *How is one customer's data kept separate from another's, and at which layer is that boundary enforced?*

---

**Strategy.** **Single-tenant.** This system serves one specific organization only. There is no tenant boundary in the data model — no `tenant_id`, no per-tenant schema, no row-level security scoped to an organization — because there is exactly one organization (per Artifact 00 Area 5, Artifact 01).

**Context propagation.** N/A — there is no tenant context to propagate. The only scoping in the system is **role-based visibility** (Artifact 02, invariant 7 — Manager sees Staff-only; Owner sees all), not tenant-based isolation. Do not conflate the two: role-based visibility is enforced per-request against the requesting Account's role; it has nothing to do with tenancy.

**Enforcement layer.** N/A — no tenant isolation to enforce.

**Shared vs. isolated.** Everything in the system is shared within this one organization. Nothing is tenant-isolated because there is only one tenant.

**Onboarding.** N/A today. **Trigger for revisiting this artifact:** the moment a second client organization is confirmed (per Artifact 00/01's explicit deferral), this artifact must be rewritten *before* any second-tenant work begins — choosing an isolation strategy (shared-schema+RLS vs. schema-per-tenant vs. database-per-tenant) and defining how tenant context propagates through every layer. That rewrite touches the data model and every query; it is the one-way door this system is knowingly leaving unbuilt.
