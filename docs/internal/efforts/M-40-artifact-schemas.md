# [M-40] Artifact schemas - machine-readable output contracts (X-2)

Status: Built through phase 4 (2026-12-08, branch `feat/m40-artifact-schemas`); phase 5, the upstream proposal, awaits the maintainer
Milestone: not yet assigned; built on a branch, awaiting a release plan slot
Issue: [#258](https://github.com/product-on-purpose/pm-skills/issues/258)
Agent: agent:claude (schemas, convention, proposal doc) + codex on `pm-lint` scripting; the upstream-proposal go/no-go stays human
Spec of record: [X-02-artifact-schemas.md](../release-plans/_unreleased/fable-innovations/X-02-artifact-schemas.md)

## Scope

JSON Schema (2020-12) output contracts for three artifact families at v1: PRD (`deliver-prd`), OKR set (`foundation-okr-writer`), experiment design (`measure-experiment-design`). Plus: a `pm-lint` CLI that validates a saved artifact against its matching schema, the authoring convention (`skills/<name>/references/output.schema.json` and an optional `metadata.output_schema` frontmatter pointer), and a candidate agentskills.io output-contract extension proposal. Post-hoc and opt-in: no generation-time enforcement, no `TEMPLATE.md` rewrites, no all-68-skills retrofit. Full requirements (REQ-1 through REQ-8), phases, and open questions live in the spec of record; this brief does not duplicate them.

## Not built in v1

- The eval-lane "schema-valid" signal (the second half of REQ-4) is deferred. The eval harness does not pass generated drafts to `pm-lint`, and no output-eval report records a schema result. v1 ships the standalone linter only. The reason and the work needed are in the spec's build note.

## Why filed now (decisions)

- **v2.32.0 D4 = B (ruled 2026-08-02):** defer C-2 (typed handoff envelope, [#224](https://github.com/product-on-purpose/pm-skills/issues/224)) but file X-2's tracking issue and this brief, making #224's promotion trigger ("X-2 ratified with one shipped schema family") reachable without an XL commitment. The filing is workstream WS-7 in [plan_v2.32.0.md](../release-plans/v2.32.0/plan_v2.32.0.md).
- **ID assignment: M-40.** Verified 2026-08-08: M-30 through M-36 are claimed (shipped or issue-backed; M-36 is the v2.31.0 zero-drift generator effort); M-37, M-38, and M-39 are penciled by the sibling parked bets X-07, X-09, and X-10 and honored as reservations per the WS-1 F-54 precedent. One leg unverified, as with F-54: the maintainer-local untracked backlog.
- **Open design questions were ruled at build time (2026-12-08):** OQ-1 strictness = lenient, OQ-2 gate placement = advisory, OQ-3 schema currency = same-PR update, enforced by a content-consistency check. The filing itself ruled none of them. The rulings and their rationale are recorded in the spec.

## Links

- Spec + implementation plan (design of record): [X-02-artifact-schemas.md](../release-plans/_unreleased/fable-innovations/X-02-artifact-schemas.md)
- Downstream dependent: [#224](https://github.com/product-on-purpose/pm-skills/issues/224) (typed handoff envelope, R-23); promotes only after Phase 2 ships one schema family
- Ruling record: [plan_v2.32.0.md](../release-plans/v2.32.0/plan_v2.32.0.md) (decision D4, workstream WS-7)
- Method lineage: the M-30/M-31/M-33 eval program and the v2.27.0 structure-over-prose finding

## Status Transitions

- Filed: issue open, no build scheduled (2026-08-08)
- Built (current): phases 1 to 4 on the build branch, advisory CI wiring included (2026-12-08); not yet released
- Shipped: when the build merges and a release tags it; phase 5 stays a separate maintainer decision
