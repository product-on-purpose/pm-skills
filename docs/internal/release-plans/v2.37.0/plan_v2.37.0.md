# v2.37.0 Release Plan: STUB

**Status:** **STUB, seeded 2026-12-08** when v2.36.0 was scoped. Nothing is scoped and nothing is ruled. This file holds the carries that the v2.36.0 scope ruling moved out.
**Owner:** Maintainers.
**Type:** Unknown.
**Previous:** v2.36.1 SHIPPED 2026-12-25, a patch cut from v2.36.0 on its own branch (plan at [`../v2.36.1/plan_v2.36.1.md`](../v2.36.1/plan_v2.36.1.md)).

---

## Sequencing note, read before scoping

The R1 re-test below predates the measurement hold. The best-in-class ruling of 2026-11-17 keeps the measurement plans on hold and runs a discovery sprint instead, with builds kept out of the repo until the sprint decides. Re-check that ruling before scheduling R1.

## M. Merged to `main` and not released yet

v2.36.1 was built from v2.36.0 plus only the tier removal, so these wait for this release.

| # | Item | Notes |
|---|---|---|
| M1 | PowerPoint generator for `utility-slideshow-creator` ([#380](https://github.com/product-on-purpose/pm-skills/pull/380)) | In the changelog under `[Unreleased]` |
| M2 | Codex manifest icons and a shorter short description ([#379](https://github.com/product-on-purpose/pm-skills/pull/379)) | It has no changelog entry yet. Add one before the release |
| M3 | Put `askit.config.json` in the release ZIP | `build-release.sh` and `build-release.ps1` list root files by name. Only agent-skills-toolkit reads this file, so a missing copy affects no user of the plugin |
| M4 | Move `.release-please-manifest.json` from 2.36.0 to the new version after the tag | It skipped 2.36.1 on purpose. See the v2.36.1 plan |

## R. The re-test queued by the v2.35.0 follow-up pilot

| # | Item | Source | Notes |
|---|---|---|---|
| R1 | **Re-test `define-problem-statement` and `discover-interview-synthesis` in their designed mode** | v2.35.0 plan, "What comes next" ([#337](https://github.com/product-on-purpose/pm-skills/pull/337)) | Each is re-tested with counted measures (facts recovered, blocking questions, faithfulness errors), improved against what the test finds, and retired only if it loses again |

## A. Carries moved from v2.35.0

| # | Item | Why it carried | Notes |
|---|---|---|---|
| A2 | **The trace table's remaining multi-claim rows** (retention, sampling, terminal disposition) | v2.33.0 R12-F1's fix stated the per-claim rule instead of re-splitting, leaving decomposition to a QA owner | Splitting rows is an authored fix, the class that churned in v2.33.0's G1 |
| A3 | **The opt-out row's subject scope** | Deferred with rationale at v2.33.0 G1 round 12 | |
| A4 | **`SKILL.md` drift after the access split** | Deferred with rationale at v2.33.0 G1 round 12 | |

## B. Carries from the v2.34.0 build and sweep

| # | Item | Source | Notes |
|---|---|---|---|
| B1 | **`develop-agent-authority-plan` stays unscheduled** behind the C-3 section 7 control-arm gate | v2.34.0 ruling R3 = B | Standing position |
| B2 | **"Does deciding this property require a model?"** | v2.34.0 control-arm salvage item 4 | Untested. It stays out of `deliver-prd` until something tests it |
| B3 | **The fabricated-metrics check stays advisory** | v2.34.0 section A items 1 and 6 | Standing position |
| B4 | **Over-marks on claims the input states were left in place** | v2.34.0 sample sweep | |
| B5 | **Sample frontmatter is outside the convention's scope** | v2.34.0 sample sweep | Standing position |
| B6 | **A garbled sentence fragment** in `skills/measure-experiment-results/references/EXAMPLE.md` | v2.34.0 sample sweep | Not located by a grep on 2026-12-08; read the file through before fixing |

## F. Deferred by earlier gates

| # | Item | Source | Notes |
|---|---|---|---|
| AUD-3 | **Eight `../docs/concepts/` and `../docs/guides/` links in `_workflows/*.md` sources target paths that no longer exist** | v2.35.0 G0 auditor pass | `scripts/gen-site.mjs` rewrites them, so the published site resolves them |
| F1-text | **Plain-text docs paths in the release ZIP** | v2.36.0 F1 build | `agents/*.md` and a few sample and command files name `site/src/content/docs/...` as plain text, not as links, so the v2.36.0 rewrite leaves them. They do not resolve inside an unzipped release |

## G. Moved out of v2.36.0 by the review rulings of 2026-12-09

| # | Item | Notes |
|---|---|---|
| G1 | [#224](https://github.com/product-on-purpose/pm-skills/issues/224) typed handoff envelope (R-23, WS-Z8) | Write a short spec and rule the `## Handoff` block's shape first. Its trigger, a shipped schema family, is met once v2.36.0 ships M-40 |
| G2 | [#268](https://github.com/product-on-purpose/pm-skills/issues/268) hook-reader fix | Make `hooks/lib` read only the root mapping's keys. The attempted v2.36.0 fix regressed three cases that must become tests first: an indented opt-in above a top-level false, a uniformly indented root, and a `guardrail_checks:` list on the next line |
| G3 | #268 reference writer and item 3 | A writer with an interleaved-writer test, and a ledger-grade `derived_from` guarantee. The v2.36.0 attempt surfaced ACL masks, symlinked ledgers, non-UTF-8 bodies, merge keys and temp-file exposure as cases a writer must handle |
| G4 | M-40 eval-lane schema signal | REQ-4's second half: run `pm-lint` on generated eval drafts and record the result |
| G5 | ZIP verifier route inventory | The verifier bundled in the ZIP checks routes against `scripts/route-manifest.txt` plus a content fallback that needs the site source, so it can disagree with CI. Ship the route inventory the release was verified against. `route-manifest.txt` also lacks the v2.32 to v2.35 release pages |
| G6 | ZIP absent-target exemption scope | The check skips all of `library/skill-output-samples/` and skill `EXAMPLE.md` and `TEMPLATE.md` files. Narrow it to illustrative destinations, so catalog entries and companion files are checked |
| G7 | `agents/pm-skill-auditor.md` | Line 43 tells users to run `scripts/pre-tag-validate.sh`, which works only in a checkout, not in an unzipped release |
| G8 | `pm-lint` Markdown parser | Replace the line-based scanner in `scripts/pm-lint.mjs` with micromark or remark. Five review rounds on hand patches did not converge. The cases listed as known limits in `docs/internal/output-schema-convention.md` become the first tests |
| G9 | Local packager version guard (v2.36.0 G1 round 1, graded high) | `build-release.sh` and `build-release.ps1` accept any version argument. On a checkout at another version they stage that checkout, pin `docs/RESOURCES.md` to the requested tag, and rewrite only the Claude manifest, then report success, because the archive check runs only in the workflows. The tag-triggered release builds from the tag with the tag's version, so a published ZIP is not affected. Fail when the requested version disagrees with the distributed version metadata (exempting the `0.0.0-ci-check` build), and have both scripts run `release-links.mjs --check` on their own ZIP |
| G10 | `check-memory-state.mjs` explicit missing path (v2.36.0 G1 round 1, graded medium) | An absent implicit `.claude/pm-skills.local.md` is correctly valid, but an explicitly named file that does not exist is also skipped with exit 0. Keep the implicit skip; exit nonzero for a missing explicit path and still check the other files given |

## C. Open from earlier cycles

| Item | State |
|---|---|
| `pm-skills-mcp` narrative | Open; that repo is in maintenance mode |
| skills.sh listing | Deferred by its own after-a-delay condition |
| D-E (plugin identity) and D-F (governance evidence map) | Deferred |
| [#268](https://github.com/product-on-purpose/pm-skills/issues/268) item 3 | The stronger `derived_from` guarantee needs a runtime writer; items 1 and 2 ship in v2.36.0 |

## D. Parked maintenance, no ruling needed

- Add the manifest checks to the pre-tag bundle.
- Fix the Format example in `docs/internal/skill-versioning.md`.
- Tighten `trancheFor` in the fabricated-metrics checker.
- `README.md` says "invocation examples for all five sub-agents". The catalog has six, and five have dispatch skills; verify against the guide it describes.
