# Output schema convention

Status: Active (built 2026-12-08, effort M-40, issue [#258](https://github.com/product-on-purpose/pm-skills/issues/258))
Owner: Maintainers
Spec of record: [X-02-artifact-schemas.md](release-plans/_unreleased/fable-innovations/X-02-artifact-schemas.md)

A skill can ship a JSON Schema that describes the shape of the artifact it produces. The schema is a companion to `references/TEMPLATE.md`, never a replacement. It checks structure after the fact, on a saved artifact. It does not judge prose quality, and it does not constrain what a model writes.

## Where a schema lives and how a skill declares it

- The file is `skills/<name>/references/output.schema.json`.
- The skill opts in with one optional frontmatter field in `SKILL.md`:

```yaml
metadata:
  output_schema: output.schema.json
```

- The value is a bare `.json` file name inside the skill's `references/` folder.
- A skill without the field declares no schema. No skill needs one.
- Adding a schema is an additive change. It takes a MINOR bump and a `HISTORY.md` row under [skill-versioning.md](skill-versioning.md).

## What a schema file contains

| Field | Rule |
|-------|------|
| `$schema` | `https://json-schema.org/draft/2020-12/schema` |
| `$id` | `urn:pm-skills:output-schema:<skill-name>` |
| `schema_version` | MAJOR.MINOR.PATCH, independent of the skill's `metadata.version` (REQ-8) |
| `title` | A plain name for the contract |
| `required` and `properties` | The sections the template requires, in template order |

Increment `schema_version` when the contract changes. A newly required section is MAJOR. A clarified description or a new optional section is MINOR or PATCH. The owning skill's version follows the rules in skill-versioning.md, not this one.

## How a Markdown artifact becomes the object a schema validates

Artifacts are Markdown, and a JSON Schema validates JSON. `mapArtifact()` in `scripts/pm-lint.mjs` converts one to the other. It reads only the heading structure the template already has.

| Markdown | Object |
|----------|--------|
| YAML frontmatter, if present | `frontmatter` (an object) |
| The first `# ` heading | `title` (a string) |
| Each `## ` heading | `sections["<heading text>"]` |
| Text under a `## ` heading | `sections[...].text`, subsections included, HTML comments removed |
| Column-0 bullets and numbered items under it | `sections[...].items` |
| Each `### ` heading under it | `sections[...].subsections["<heading text>"]` with its own `text` |
| Heading line numbers | `line` on each section and subsection |

Headings inside fenced code blocks and HTML comments are ignored. `####` and deeper stay inside the text of their parent. If a `##` heading repeats, the first one is validated and the repeat is reported. Run `node scripts/pm-lint.mjs --skill=<name> --artifact=<path> --dump` to print the object for any file.

The schema keys are the template's own heading text, such as `Goals & Success Metrics`. That keeps the schema derivable from the template (REQ-2): to write a schema, list the template's `##` headings in order.

## Strictness: lenient at v1 (OQ-1 = B)

- A required section must be present and non-empty.
- Subsections are free-form. A schema does not require any `###` heading.
- Conditional template sections are optional properties, because structure cannot decide whether their condition holds.
- The three v1 schemas add no other constraint. They do not check the title, the frontmatter or list-item counts, because the template does not require those as sections.
- Tightening a schema is a `schema_version` MAJOR change, made family by family.

## Linting an artifact

```
node scripts/pm-lint.mjs --skill=deliver-prd --artifact=path/to/prd.md
node scripts/pm-lint.mjs --skill=deliver-prd --artifact=library/skill-output-samples/deliver-prd/<sample>.md --sample
node scripts/pm-lint.mjs --skill=deliver-prd --samples
```

Each finding prints as `path:line: message`. The exit code is 0 when the artifact conforms, 1 on findings, and 2 on a usage or setup error. `--sample` lints only the `## Output` section of a library sample, keeping file line numbers. `--samples` lints every library sample of the skill and reports how many conform.

## Keeping a schema current (OQ-3)

When a template gains or loses a `##` section, change the schema in the same pull request. Two advisory checks guard the schema files:

- `node scripts/check-schema-validity.mjs` checks that each schema file is well-formed, strict-compilable 2020-12, versioned, and declared by its skill.
- `node scripts/check-schema-validity.mjs --currency` checks that the schema's sections and the template's `##` headings still match.

Both run as advisory steps in `.github/workflows/validation.yml`. The validity check promotes to enforcing once a fourth skill family adopts a schema. The currency check promotes with it.

## Schemas shipped at v1

| Skill | Required sections | Optional sections |
|-------|-------------------|-------------------|
| `deliver-prd` | 10 | `AI Behavior and Evaluation`, `Agent Execution Contract` |
| `foundation-okr-writer` | 9 | `Disclosure` |
| `measure-experiment-design` | 11 | none |
