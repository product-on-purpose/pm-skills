# foundation-okr-writer - Version History

| Version | Date | Release | Effort | Type | Summary |
|---------|------|---------|--------|------|---------|
| 1.2.0 | 2026-12-08 | v2.36.0 | M-40 | minor | Adds `references/output.schema.json` (schema_version 1.0.0), a JSON Schema for the OKR set structure, and declares it with the optional `metadata.output_schema` field. `scripts/pm-lint.mjs` can now check a saved OKR set for its required sections. Adoption is opt-in and the prose contract is unchanged. The 3 shipped library samples pass the schema; earlier saved OKR sets are not checked. |
| 1.1.0 | 2026-08-08 | v2.32.0 | F-54 | minor | Project Memory Contract: reads phase, active_initiative and prior decisions; writes the OKR set as a decision artifact. |
| 1.0.0 | 2026-04-30 | v2.12.0 | F-40 | added | Initial release: outcome-based OKR drafting, review, rewrite and coaching across five entry modes. |

## 1.2.0 (2026-12-08)

Released in [v2.36.0](../../site/src/content/docs/releases/Release_v2.36.0.md). Effort: M-40 (artifact schemas, [#258](https://github.com/product-on-purpose/pm-skills/issues/258)).

Adds a machine-readable output contract beside the template. The schema lists the nine required top-level sections of `references/TEMPLATE.md` and makes `Disclosure` optional. Subsections are free-form. Adoption is opt-in. The skill's prose contract, instructions and template are unchanged. The 3 library OKR samples pass the schema. Earlier saved OKR sets have not been checked: an archived set that names a required section differently, such as "Decisions, Owners & Open Items" in place of "Open Questions", would fail the linter.

### Changes
- Added `references/output.schema.json` (JSON Schema 2020-12, `schema_version` 1.0.0).
- Declared it with `metadata.output_schema` in the frontmatter.

## 1.1.0 (2026-08-08)

Released in v2.32.0. Effort: F-54 (memory-aware cohort, B2).

Adds a `## Project Memory Contract` section declaring what this skill reads from and appends to
`.claude/pm-skills.local.md`. Additive and inert: with no memory file the skill behaves exactly as
before. Writes are proposed for confirmation unless `memory_auto_append: true` is set.

### Changes
- Declared the project-memory read/write contract.

## 1.0.0 (2026-04-30)

Initial release. Outcome-based OKR drafting, review, rewrite, and coaching across five entry
modes (Guided, One-Shot, Sustained Coach, Audit Only, Rewrite), with constraint rules that
refuse to fabricate baselines or targets and reframe feature-delivery key results as outcomes.
