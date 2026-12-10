# v2.36.0 Release Plan

**Status:** **SHIPPED AND DELIVERED 2026-12-10** (annotated tag `v2.36.0` at `b9005a55` (tag object `64c48eb7`); tag CI and GitHub Release recorded below. Delivered through the `agent-plugins` registry re-pin, product-on-purpose/agent-plugins#163 (registry 1.134.0, merged as `e4e22e79`); `check-delivery-pin.mjs` reports the registry serving v2.36.0 at `b9005a55`).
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
| W2 | [#338](https://github.com/product-on-purpose/pm-skills/pull/338) optional JavaScript-rendering scraper path in `discover-competitive-analysis` 2.3.0 | claude edits, maintainer merges | **Merged** in [#338](https://github.com/product-on-purpose/pm-skills/pull/338) (`a3b73376`) on 2026-12-09, after the maintainer approved the held fork CI runs |
| W3 | [#308](https://github.com/product-on-purpose/pm-skills/pull/308) `deliver-prd` AI Behavior and Evaluation sample (the first of the two `deliver-prd` slots in [#282](https://github.com/product-on-purpose/pm-skills/issues/282)) | claude cleans up, maintainer merges | **Merged** in [#308](https://github.com/product-on-purpose/pm-skills/pull/308) (`01023b61`) on 2026-12-09. A stray leading space before `context:` broke the sample's YAML frontmatter in CI; it was fixed on the contributor branch (`7e6f89fd`) before merge |
| W10 | [#367](https://github.com/product-on-purpose/pm-skills/pull/367) `deliver-prd` Agent Execution Contract sample (the second #282 slot, confirmed to the contributor on 2026-12-09) | claude reviews, maintainer merges | **Merged** in [#367](https://github.com/product-on-purpose/pm-skills/pull/367) (`ba7123ae`) on 2026-12-09, after #308, with the sample counts taken to 205. [#282](https://github.com/product-on-purpose/pm-skills/issues/282) closed by hand with a comment crediting both contributors |
| W4 | F1: the release ZIP rewrites relative links into `site/src/content/docs/` to published-site URLs | claude | **Merged** in [#364](https://github.com/product-on-purpose/pm-skills/pull/364) (`0d5446d1`) after three Codex rounds and ruling R5. The Windows PowerShell 5.1 build was checked by hand |
| W5 | [#356](https://github.com/product-on-purpose/pm-skills/issues/356) homepage "Skills by Phase" diagram and the empty template diagram | claude | **Merged** in [#360](https://github.com/product-on-purpose/pm-skills/pull/360) (`1cdea046`), with a fix for content-root links that sent every homepage link to GitHub. `utility-mermaid-diagrams` 1.1.1 |
| W6 | [#268](https://github.com/product-on-purpose/pm-skills/issues/268) item 1: state-file shape validator | claude | **Merged** in [#363](https://github.com/product-on-purpose/pm-skills/pull/363) (`8a5f3a18`) after ruling R3. #268 stays open for the work in v2.37.0 section G |
| W7 | [#267](https://github.com/product-on-purpose/pm-skills/issues/267) remove the About-sync step from `release-please.yml` | claude | **Merged** in [#359](https://github.com/product-on-purpose/pm-skills/pull/359) (`701e16aa`); #267 closed |
| W8 | [#258](https://github.com/product-on-purpose/pm-skills/issues/258) M-40 phases 1 to 4: three `output.schema.json` files, `pm-lint`, schema checks, convention, upstream proposal draft | claude | **Merged** in [#365](https://github.com/product-on-purpose/pm-skills/pull/365) (`2a5d7590`) after five Codex rounds, with three scanner cases recorded as known limits (ruling R7). Phase 5 (opening the proposal upstream) stays with the maintainer; the eval-lane schema signal is deferred |
| W9 | [#224](https://github.com/product-on-purpose/pm-skills/issues/224) typed handoff envelope (R-23, WS-Z8) | - | **Moved to v2.37.0** (ruling R6) |

## Review and stopping condition

Each built branch (W4, W6, W8, W9) gets a Codex adversarial review against `main` before its pull request merges. Findings graded critical or important are fixed and the review re-runs.

**Stopping condition, fixed before round one:** a branch is clear when a round returns no critical or important finding. If round 3 still returns one, the branch stops and the maintainer decides. A run that exits 1 or prints "Turn failed" is aborted, not clean, and re-runs.

Runbook G1 then reviews the whole release before the tag.

## Review rulings (2026-12-09)

Every built branch reached its stopping point, so the maintainer ruled each one. The Codex review texts stay in the session that ran them; the findings are summarized here.

| # | Branch | Review history | Ruling |
|---|---|---|---|
| R3 | #268 memory validation | Rounds 1 to 3 each found important defects. Each hook-reader fix caused a new regression in the shipped hook | **Cut to the validator alone.** The hook stays as on main, the reference merge helper is removed, and the validator reports where the hook reads a key differently from the YAML. A scoped round 4 confirmed the cut and found two small issues, fixed before merge with no further round |
| R4 | #258 M-40 | Round 3 confirmed the round-2 fixes and found two parser defects. The fix for them (round 4) introduced three new edge cases | **Fix the three, then one more round** |
| R5 | F1 ZIP links | Round 3 found a shell-injection path from the manual-dispatch tag input (added in round 2), a byte-order mark from Windows PowerShell 5.1, a 404 URL mismatch, and two scoping issues | **Fix the injection, the byte-order mark and the 404 check; record the two scoping issues in v2.37.0; merge with no further round** |
| R6 | #224 typed handoff | Not built. Its design source is two sentences, and its trigger asks for a shipped schema family | **Move to v2.37.0**, with a short spec and a ruling on the Handoff block's shape before any build |
| R7 | #258 M-40 | Round 5 found three narrower scanner cases: a comment that closes after the Output heading line, an inline code span that soft-wraps across lines, and backslash-heavy frontmatter that escapes past the size cap | **Ship with known limits.** The defect class is structural (a line-based scanner, not a Markdown parser), so the parser swap moves to v2.37.0 |

The lesson repeats the v2.33.0 G1 one: removing code converged, and authoring fixes for adversarial edge cases kept producing new ones.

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

The 2.36.0 CHANGELOG section was written from this ledger, the workstream table and the commits since `v2.35.1` at G2. It adds a one-line note for #354, #355 and #357 together, and leaves the hidden-type bumps out by design.

## Gate evidence

| Gate | Evidence |
|---|---|
| G0 | `pre-tag-validate.ps1` ALL CHECKS PASSED on `main` at `ba7123ae` before release prep; `check-emdash-scars` clean; `gen-skill-manifest --check` current. Re-run on the release-prep head at G2.5 |
| G1 | Codex `adversarial-review --base v2.35.1 --scope branch` on the whole release, under a stopping condition fixed before round 1 (clear when no critical or high finding remains outside rulings R3, R5 and R7). Round 1 (`21328dc0`): needs-attention, one high, two medium, one low. The archive-check claim was narrowed to what runs, the README badge link made absolute, and the deliver-prd 3.2.0 sample count corrected to 6, all in `275208b5`; the local packager version guard and the memory validator's explicit-missing-path exit moved to v2.37.0 as G9 and G10, because the tag-triggered workflow builds with the tag's own version and enforces the manifest match. Round 2 (`275208b5`): one medium, clear under the stopping condition; its wording fix is `fca928ac`. The maintainer's approval for the tag and release was given by running the release with `--release` |
| G2 | Versions 2.36.0 in `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`, `library.json`, `package.json` and `package-lock.json`; manifest description tails; CHANGELOG 2.36.0 section, with the stale 2.35.0 ZIP-links line marked resolved; `Release_v2.36.0.md`; marketplace pin, README rows, site changelog mirror, releases index and compatibility stamp regenerated by `gen-derived-surfaces`; five HISTORY rows flipped from unreleased to v2.36.0 (`deliver-prd`, `discover-competitive-analysis`, `foundation-okr-writer`, `measure-experiment-design`, `utility-mermaid-diagrams`) |
| G2.5 | Release PR #369 squash-merged as `b9005a55`; Validation, Validate Plugin Packaging, CodeQL and the Pages deploy green on that commit before the tag. A Dependabot updater job for `css-what` in `/site` failed on the same commit; it is not a release gate |
| G3 | `git tag -a v2.36.0 b9005a55`, pushed 2026-12-10. Tag CI green: Release and Validate Plugin Packaging. GitHub Release live with `pm-skills-v2.36.0.zip`, its `.sha256` and `manifest.txt`. The published ZIP was downloaded, its checksum matched, and `release-links.mjs --check --version 2.36.0` on the extracted archive reported 630 Markdown files, 581 site URLs and 0 problems; no relative link into the docs source survives |
| G4 | Delivery: DELIVERED 2026-12-10 by the `agent-plugins` re-pin, product-on-purpose/agent-plugins#163; `check-delivery-pin.mjs` exits delivered. release-please manifest reconciled to 2.36.0 in this hygiene change. The v2.37.0 stub carries both deferrals from G1 round 1 (G9, the local packager version guard; G10, the memory validator's explicit missing path). Shadow release-please PR #361 left untouched |
