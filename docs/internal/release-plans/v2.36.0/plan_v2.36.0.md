# v2.36.0 Release Plan

**Status:** **SCOPED 2026-12-08, in build.** The maintainer ruled the shape and added seven items the same day. Nothing is tagged.
**Owner:** Maintainers.
**Type:** MINOR. PR #338 is a `feat`, and three skills take MINOR bumps for their output schemas.
**Previous:** v2.35.1 SHIPPED 2026-11-13 (tag `v2.35.1` at `38511f61`; plan at [`../v2.35.1/plan_v2.35.1.md`](../v2.35.1/plan_v2.35.1.md)).
**Next:** [`../v2.37.0/plan_v2.37.0.md`](../v2.37.0/plan_v2.37.0.md) holds the carries this ruling moved out.

---

## Scope ruling (2026-12-08)

**The release shape is option C: community contributions and working ZIP links.** v2.34.0, v2.35.0 and v2.35.1 were all inward-facing. The stub asked that a third in a row be a deliberate ruling, so this release faces outward instead. Two outside pull requests land, and installs from the release ZIP stop carrying dead links.

The options were:

- **A.** No release; merge only the site and dependency fixes.
- **B.** A patch carrying the #308 sample.
- **C.** A small MINOR with both outside pull requests and the ZIP link fix. **Ruled.**
- **D.** Hold until the discovery sprint produces a survivor.

The maintainer then added seven issues to the build: #357, #356, #282, #268, #267, #258 and #224. With [#258](https://github.com/product-on-purpose/pm-skills/issues/258) (output schemas) in scope, the release has a second story: three skills gain machine-checkable output contracts.

Three sub-rulings were made the same day:

| Item | Ruling |
|---|---|
| PR #338 (Firecrawl path) | **B.** Keep the feature, make the wording vendor-neutral, and drop the `utm_` tracking parameters. The author was asked first on the pull request |
| Issue #282 (AI conditional samples) | **Confirm the outside contributor's claim** on the Agent Execution Contract slot. For this release, #282 means landing PR #308. The issue stays open for that contributor |
| Issue #267 (About sync) | **Drop the automated step** and keep the manual G4 step. No token gains the Administration permission |

Facts checked at ruling time: no skill, command, agent or library file changed between `v2.35.1` and `main` at `8c272191`, so a release cut before this build would have delivered nothing.

## Workstreams

| # | Item | Owner | State |
|---|---|---|---|
| W1 | [#357](https://github.com/product-on-purpose/pm-skills/pull/357) dompurify 3.5.1, clearing Dependabot alerts 98 and 99, plus [#358](https://github.com/product-on-purpose/pm-skills/pull/358) site dependencies | claude | **Merged** (`83d44124`, `8c272191`) |
| W2 | [#338](https://github.com/product-on-purpose/pm-skills/pull/338) optional JavaScript-rendering scraper path in `discover-competitive-analysis` 2.3.0 | claude edits, maintainer merges | Author asked; neutral-wording edit pending |
| W3 | [#308](https://github.com/product-on-purpose/pm-skills/pull/308) `deliver-prd` AI Behavior and Evaluation sample (closes the #282 slot it claimed) | claude cleans up, maintainer merges | Needs main merged in, 5 em-dashes replaced, counts rechecked |
| W4 | F1: the release ZIP rewrites relative links into `site/src/content/docs/` to published-site URLs | claude | Built; under adversarial review |
| W5 | [#356](https://github.com/product-on-purpose/pm-skills/issues/356) homepage "Skills by Phase" diagram and the empty template diagram | claude | Not started |
| W6 | [#268](https://github.com/product-on-purpose/pm-skills/issues/268) items 1 and 2: state-file shape validator and a reference merge procedure with an interleaving test | claude | Built; under adversarial review. Item 3 moves to v2.37.0, so #268 stays open |
| W7 | [#267](https://github.com/product-on-purpose/pm-skills/issues/267) remove the About-sync step from `release-please.yml` | claude | Built with this plan record |
| W8 | [#258](https://github.com/product-on-purpose/pm-skills/issues/258) M-40 phases 1 to 4: three `output.schema.json` files, `pm-lint`, schema checks, convention, upstream proposal draft | claude | Built; under adversarial review. Phase 5 (opening the proposal upstream) stays with the maintainer |
| W9 | [#224](https://github.com/product-on-purpose/pm-skills/issues/224) typed handoff envelope (R-23, WS-Z8) | claude | Waits on W8 merging, which is its promotion trigger |

## Review and stopping condition

Each built branch (W4, W6, W8, W9) gets a Codex adversarial review against `main` before its pull request merges. Findings graded critical or important are fixed and the review re-runs.

**Stopping condition, fixed before round one:** a branch is clear when a round returns no critical or important finding. If round 3 still returns one, the branch stops and the maintainer decides. A run that exits 1 or prints "Turn failed" is aborted, not clean, and re-runs.

Runbook G1 then reviews the whole release before the tag.

## Release mechanics

- The cut follows the six-gate runbook at `site/src/content/docs/contributing/release-runbook.md`, from a fresh context.
- Delivery needs the agent-plugins registry re-pin after the tag.
- The HISTORY rows for the three M-40 skills say "unreleased" and take `v2.36.0` at G2.
- The CHANGELOG line from v2.35.0 that says the reference links resolve only in a git or marketplace install becomes stale once W4 ships; G2 rewrites it.

## E. Landed on main since v2.35.1 (untagged)

This ledger is for the G2 CHANGELOG pass. Update it as pull requests merge.

| Pull request | What landed | In `[Unreleased]`? |
|---|---|---|
| #341, #349, #352 | CodeQL action bumps (`ci(deps)`, hidden type) | No, by design |
| #342, #347, #350, #353, #358 | Site dependency bumps (`chore(deps)`, hidden type) | No, by design |
| #345, #346 | v2.35.1 post-tag records (`docs`) | No, by design |
| #354 | The docs site moves to mermaid 12, clearing Dependabot alert 84 | No; consider a one-line note |
| #355 | Two site diagrams that failed to render are fixed | No; consider a one-line note |
| #357 | dompurify 3.5.1, clearing Dependabot alerts 98 and 99 | No; consider a one-line note |
