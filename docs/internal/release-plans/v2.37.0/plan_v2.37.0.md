# v2.37.0 Release Plan: STUB

**Status:** **STUB, seeded 2026-12-08** when v2.36.0 was scoped. Nothing is scoped and nothing is ruled. This file holds the carries that the v2.36.0 scope ruling moved out.
**Owner:** Maintainers.
**Type:** Unknown.
**Previous:** v2.36.0, in build (plan at [`../v2.36.0/plan_v2.36.0.md`](../v2.36.0/plan_v2.36.0.md)).

---

## Sequencing note, read before scoping

The R1 re-test below predates the measurement hold. The best-in-class ruling of 2026-11-17 keeps the measurement plans on hold and runs a discovery sprint instead, with builds kept out of the repo until the sprint decides. Re-check that ruling before scheduling R1.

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
