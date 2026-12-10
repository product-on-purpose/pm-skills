# measure-experiment-design - Version History

| Version | Date | Release | Effort | Type | Summary |
|---------|------|---------|--------|------|---------|
| 2.2.0 | 2026-12-08 | v2.36.0 | M-40 | minor | Adds `references/output.schema.json` (schema_version 1.0.0), a JSON Schema for the experiment design structure, and declares it with the optional `metadata.output_schema` field. `scripts/pm-lint.mjs` can now check a saved design for its required sections. Adoption is opt-in and the prose contract is unchanged. The 3 shipped library samples pass the schema; earlier saved designs are not checked. |
| 2.1.0 | 2026-06-10 | v2.26.0 | F-12-batch-4 | minor | Quality convergence: When NOT to Use + output-contract enumeration (F-12 Batch 4) |
| 2.0.1 | 2026-06-10 | v2.26.0 | F-12-batch-0 | patch | Description rewrite for trigger accuracy (boundary disambiguation; 2026-06-09 audit, v2.26.0 Batch 0) |
| 2.0.0 | 2026-01-26 | - | - | baseline | Prior published version |

## 2.2.0 (2026-12-08)

Released in [v2.36.0](../../site/src/content/docs/releases/Release_v2.36.0.md). Effort: M-40 (artifact schemas, [#258](https://github.com/product-on-purpose/pm-skills/issues/258)).

Adds a machine-readable output contract beside the template. The schema lists the eleven required top-level sections of `references/TEMPLATE.md`. It is lenient: subsections are free-form. Adoption is opt-in. The skill's prose contract, instructions and template are unchanged. The 3 library design samples pass the schema. Earlier saved designs have not been checked, and a design that omits a required section would fail the linter.

### Changes
- Added `references/output.schema.json` (JSON Schema 2020-12, `schema_version` 1.0.0).
- Declared it with `metadata.output_schema` in the frontmatter.

## 2.1.0 (2026-06-10)

Quality-convergence minor (F-12 Batch 4): added a "When NOT to Use" section with boundary pointers to neighboring skills, and the Output Format now enumerates the template sections a complete artifact fills. No template or example changes.

## 2.0.1 (2026-06-10)

Description-only patch (F-12 Batch 0, from the 2026-06-09 repo audit): the trigger-surface description was rewritten to disambiguate collision pairs with an explicit boundary pointer to the sibling skill. No body, template, or behavior changes.

## 2.0.0 (2026-01-26)

Baseline row for the prior published version; see git history for its changes.
