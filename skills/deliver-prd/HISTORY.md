# deliver-prd - Version History

| Version | Date | Release | Effort | Type | Summary |
|---------|------|---------|--------|------|---------|
| 3.2.0 | 2026-12-08 | v2.36.0 | M-40 | minor | Adds `references/output.schema.json` (schema_version 1.0.0), a JSON Schema for the PRD structure, and declares it with the optional `metadata.output_schema` field. `scripts/pm-lint.mjs` can now check a saved PRD for its required sections. Adoption is opt-in and the prose contract is unchanged. Every library sample shipped with this release passes the schema; earlier saved PRDs are not checked. |
| 3.1.0 | 2026-10-16 | v2.34.0 | - | minor | `AI Behavior and Evaluation` recommends what the 2026-10-16 control-arm test found missing: runs per case at production settings, a row for content the model reads (data, never instructions), and a row for output reaching a lower-access audience. The column becomes "Pass rule", resolving its conflict with the no-rate guidance, and the trigger excludes properties a deterministic check can decide. Every addition is recommended or conditional; none is a new contract item. |
| 3.0.0 | 2026-08-21 | v2.33.0 | C-1 | **major** | Two conditional sections: `AI Behavior and Evaluation` (behavior requirements linked to the evidence that they hold) and `Agent Execution Contract` (authoritative sources, do-not-touch, an FR-n verification map, stop-and-escalate). **Also replaces the evaluation-set sizing method**: saturation stopping ("smallest N where adding cases stops changing the verdict") is stopping on the observed outcome, so sizing is now risk-based with named slices, a coverage floor per slice, and held-out cases, and the section explicitly declines to license a failure-rate claim. **Retyped from 2.3.0 minor before release** (G1 adversarial finding 1): when the condition applies, a section plus two checklist items are required for completeness, which is the tie-breaker rule's major case. 2.3.0 never shipped. |
| 2.2.0 | 2026-08-08 | v2.32.0 | F-54 | minor | Project Memory Contract: reads prior interpretation artifacts, writes the PRD as a decision artifact. |
| 2.1.0 | 2026-06-10 | v2.26.0 | F-12-batch-1 | minor | Quality convergence: When NOT to Use + output-contract enumeration (F-12 Batch 1) |
| 2.0.0 | 2026-01-26 | - | - | baseline | Prior published version |


## Measured against a no-skill control (2026-10-30)

Not a version change. No file the skill loads changed, so 3.1.0 stands.

Two pre-registered pilots ran this skill in three arms on the same three fictional scenarios: the full skill, its template alone, and a model with no skill. Three blind judges compared the arms. A skill counted as adding value when at least two judges preferred it to the no-skill arm.

- **Capable model, complete inputs (2026-10-29): no measurable gain.** The template alone matched the full skill, and neither beat the no-skill arm.
- **Smaller model, thin inputs (2026-10-30): a narrow gain, carried by the template.** Two judges preferred the skill's specs to the no-skill arm's. One asked which spec an engineering lead would send back with fewer blocking questions. The other asked which spec named what is still unknown. The third judge looked for costly mistakes and preferred the no-skill arm. The template alone beat or tied the full skill with every judge.
- **Designed mode, counted instead of judged (2026-11-03): not measurable.** A third pre-registered test had a model playing the engineering lead count each spec's blocking questions, the judge's question above turned into a number. Given the same specs, that counter disagreed with itself on up to 39 percent of them from one draw to the next, so the test cannot show a difference in either direction.

What this supports: with a smaller model and thin inputs, the template helps produce a spec that engineers can build from. It does not show better product decisions, because the no-skill arm ranked first on that question in all three scenarios. The result rests on three artifacts per arm, nine in all, and one changed scenario would reverse it.

## 3.2.0 (2026-12-08)

Released in [v2.36.0](../../site/src/content/docs/releases/Release_v2.36.0.md). Effort: M-40 (artifact schemas, [#258](https://github.com/product-on-purpose/pm-skills/issues/258)).

Adds a machine-readable output contract beside the template. The schema lists the nine required top-level sections of `references/TEMPLATE.md`. `Appendix` and the two conditional sections are optional, because the skill includes them only when they apply. It is lenient: subsections are free-form. Adoption is opt-in. The skill's prose contract, instructions and template are unchanged. All 6 library PRD samples shipped with v2.36.0 pass the schema, including the two added in that release. Earlier saved PRDs have not been checked, and a PRD that omits a required section would fail the linter.

### Changes
- Added `references/output.schema.json` (JSON Schema 2020-12, `schema_version` 1.0.0).
- Declared it with `metadata.output_schema` in the frontmatter.

## 3.1.0 (2026-10-16)

Released in [v2.34.0](../../site/src/content/docs/releases/Release_v2.34.0.md), under ruling R1 (re-scope the release around the deliver-prd increment) in its release plan.

Two proposed AI skills, an evaluation spec and a behavior spec, were tested against a no-skill control on 2026-10-16, and neither was built. Three of their decisions beat the control or caught what skilled analysts skipped, and the judges found two defects in this skill's shipped section. This version carries those into the section they came from.

**Why this is a MINOR, given the 3.0.0 precedent.** At 3.0.0, a conditional section was retyped MAJOR because it was required when triggered and came with new checklist items. Nothing here is required. The new rows and the runs-per-case field are marked recommended in the template and in Step 5, and the rate field applies only when a requirement is stated as a rate. The Output Format enumeration is unchanged, and no Quality Checklist item is added. The one checklist edit rewords "a threshold" to "a pass rule"; a 3.0.0 PRD with a threshold still has a pass rule, so nothing compliant becomes non-compliant.

### Changes
- **Runs per case, recommended.** The Evaluation Set asks how many times each case runs at production settings and when a case counts as passed, because the same case can pass once and fail the next time.
- **AB-4, content the model reads is data.** A recommended row, included when the model reads content that neither the product's instructions nor the user told it to obey: instructions inside that content are never followed.
- **AB-5, no lower-access audience.** A recommended row, included when the output is shown to people other than the one whose access produced it: the output never reaches an audience with less access than its source.
- **"Passing threshold" becomes "Pass rule".** The column invited percentage thresholds while the Evaluation Set guidance said a curated set supports no rate. The pass rule is fixed before the run and applies per case. A rate belongs there only when a designed sample, drawn separately from the curated set, backs it.
- **If a requirement is stated as a rate.** A conditional field in the Evaluation Set: a rate can be verified only by a designed sample. Until one exists, the rate is kept with its verification marked unresolved, and pass rules per case count as additional evidence. The 3.0.0 guidance already said a rate needs a designed sample, so this restates that rule where requirements are written rather than adding a new one.
- **Trigger scope.** A property that a deterministic check can decide does not bring a feature under this section just because a model produced the output.

Not added: a per-property question asking whether deciding a property requires a model. It was a candidate from the same test, but nothing tested it, so it stays out.

## 3.0.0 (2026-08-21)

**Why this is a MAJOR, and why it was first typed 2.3.0.** The content below shipped as a drafted
`2.3.0` minor on 2026-08-16, on the reasoning that conditional sections cannot break existing usage.
The v2.33.0 G1 adversarial review overturned that reasoning before the tag, and the ruling was to
retype rather than defend it. `2.3.0` never shipped, so the published line runs 2.2.0 to 3.0.0.

Conditionality narrows *who* is affected; it does not change *what happens to them*. For a PRD whose
feature output comes from a model, `AI Behavior and Evaluation` is now required for completeness, and
a new Quality Checklist item must pass, with a second applying whenever an evaluation set is sized.
(A third new item ships at 3.0.0 but is conditioned on the executor lacking authoring context, which
is an independent trigger and not part of this one.) That is the tie-breaker rule in
[`skill-versioning.md`](../../docs/internal/skill-versioning.md) verbatim: *"If a user must do
something new to stay compliant with the skill's required contract, classify as major"*, plus its
worked cases *"'You must now include section X' -> major"* and *"New required checklist item added ->
major"*. The invalidation is concrete rather than theoretical: the `orbit_ideal` and
`orbit_reality` samples describe an AI-generated summary feature and carry no such section, so both
were non-compliant with the skill that produced them the moment this content landed.

**Four versions of this block, three reworks, and the fourth is the one that shipped.** The drafted
version used saturation stopping. Round 1 replaced it with a risk-based floor. Round 2 found that
floor had no derivation rule and was hand-waving one level up, and its remedy (D12) added a
rule-of-three derivation with a worked example. **Round 3 found that remedy worse than the problem**:
it computed its bound from the full slice while the same template holds 25 percent back from tuning,
so it claimed roughly 3.5x more protection than the design supported. A number that looks
statistical but is not carries more authority than an obviously rough one.

**D15 ruled the honest-minimal path.** The derivation and every number in it are gone. A floor is
stated as what it is, a coverage commitment that a named failure mode was searched for
deliberately, and the section explicitly declines to license a failure-rate claim, saying that an
honest rate needs a sampling frame, a preregistered threshold, and independence assumptions a
curated slice usually violates. The Quality Checklist item triggered by "an evaluation set is
sized" grades the coverage commitment rather than a derivation. Deriving a defensible sizing method carries to v2.34.0, gated on a
control arm, because three attempts inside one release cycle produced saturation stopping, an
underived floor, and an overstatement.

Note that a skill MAJOR does not imply a repo MAJOR. `skill-versioning.md` states the repo versions
independently, so this ships inside the v2.33.0 minor.

AI-product family Track 1 (effort C-1), the two `deliver-prd` increments ruled in
[the C-3 spec](../../docs/internal/release-plans/v2.32.0/spec_c3-ai-product-family.md) section 2.2.
Both sections are **conditional**: a PRD for an ordinary deterministic feature built by the team that
wrote it is unchanged and still complete. What conditionality does *not* do is keep the change minor
for the population the condition selects.

**`AI Behavior and Evaluation`, when the output comes from a model.** A model's output varies run to
run, so "it works" is a claim that needs evidence attached to it. The section pairs each behavior
that is a requirement of the release with how it will be shown to hold and at what threshold.
Refusal and abstention get their own rows because a model has no dependable default for either, so
what the feature does when it should *not* answer is a requirement rather than an implementation
detail. Components of a multi-step feature are scored separately, since an end-to-end pass rate
hides which step failed. Case-set size is stated as a method, never as a borrowed number.

**Evaluation-set sizing was replaced at 3.0.0 (G1 adversarial finding 3).** The drafted method was
"the smallest N where adding cases stops changing the verdict", which is optional stopping on the
observed outcome: the answer depends on the order cases arrive in, and a verdict typically
stabilises *before* the rare and harmful slices appear, because rare cases are rare. Sizing is now
risk-based: name the slices that must be covered, set a coverage floor per slice and say what that
floor buys, and hold cases back from tuning. **The section does not license a failure-rate claim at
all**, and says so explicitly: report raw counts per slice against the floor each was held to. An
honest rate needs a sampling frame, a threshold fixed before the run, and independence assumptions a
curated slice usually violates. The no-borrowed-number rule is unchanged.

**`Agent Execution Contract`, when an executor implements without the authoring context.** A coding
agent, an outside contractor, or a team picking the work up cold cannot infer what the author
already knows. The section declares four things: which sources are authoritative and which wins when
two disagree, what must not be touched and why, how each existing `FR-n` is verified and by whom,
and the conditions where the executor stops and escalates rather than deciding. It is a
`deliver-prd` increment rather than a new AI skill because agent execution is a handoff mode for
ordinary software work, not a property of AI products: a human contractor benefits from the same
declarations.

~~Minor rather than major: both sections are additive and skippable, the existing `FR-n` scheme is
reused rather than replaced, and no shipped section changed. A rewrite would have been a skill-major
under the versioning tie-breaker and would have forced regenerating three thread samples.~~
**Corrected 2026-08-21 (G1 adversarial finding 1).** "Skippable" was the load-bearing error. The
sections are skippable only for features the condition does not select; for the features it does
select they are required, and the tie-breaker asks whether existing usage breaks, not whether some
users are unaffected. Reusing `FR-n` and leaving shipped sections unchanged are both true and both
irrelevant to the test. The sample-regeneration cost the paragraph treats as an argument against
major was in fact already incurred: `orbit_ideal` is retrofitted at this version and `orbit_reality`
carries a contract-vintage note.

### Changes
- Added the conditional `AI Behavior and Evaluation` section, with an `AB-n` behavior scheme
  paralleling the existing `FR-n` and `US-n`.
- Added the conditional `Agent Execution Contract` section, keyed off the existing `FR-n` IDs.
- Instructions gained two conditional steps; Output Format names both sections and states that a
  PRD omitting a section its feature does not need is complete, while one including an empty
  section is not. The Quality Checklist gained three conditional items: one triggered by model
  output, one by an evaluation set being sized, and one by an executor implementing without the
  authoring context. The first two are AI-related; the third is an independent trigger, so no
  single condition makes all three apply.
- `EXAMPLE.md` gained a filled-in Agent Execution Contract, keyed off its existing `FR-1` through
  `FR-11`. The recurring-tasks feature has no AI component, so the AI section stays legitimately
  absent, but the execution contract is not AI-specific and a non-AI example can carry it honestly.
  The map covers **all eleven** requirements rather than a representative few, because a partial map
  would contradict the template's own "one row per FR-n" rule, and an example contradicting its
  template is exactly the defect [#251](https://github.com/product-on-purpose/pm-skills/issues/251)
  reported against `foundation-persona`.

**Version note.** Two increments, one bump. Both ship in the same release, so they fold into a single
version rather than stepping through two. That follows this cycle's own precedent:
`define-prioritization-framework` took two independently minor-worthy changes from WS-2 and WS-3
into one `1.3.0`, recorded in its HISTORY as "folded into this same unreleased version". The
single version is `3.0.0` rather than the drafted `2.3.0`; the spec's phrase "two additive minors"
described the intent at scoping time and did not survive the G1 review.

## 2.2.0 (2026-08-08)

Released in v2.32.0. Effort: F-54 (memory-aware cohort, B2).

Adds a `## Project Memory Contract` section declaring what this skill reads from and appends to
`.claude/pm-skills.local.md`. Additive and inert: with no memory file the skill behaves exactly as
before. Writes are proposed for confirmation unless `memory_auto_append: true` is set.

### Changes
- Declared the project-memory read/write contract.
## 2.1.0 (2026-06-10)

Quality-convergence minor (F-12 Batch 1): added a "When NOT to Use" section with boundary pointers to neighboring skills, and the Output Format now enumerates the template sections a complete artifact fills. No template or example changes.

## 2.0.0 (2026-01-26)

Baseline row for the prior published version; see git history for its changes.
