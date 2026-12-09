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
| Body under a `## ` heading | `sections[...].text`: the body text, subsection bodies included, with heading lines and HTML comments removed. A section made only of bare `###` headings is empty |
| Column-0 bullets and numbered items under it | `sections[...].items` |
| Each `### ` heading under it | `sections[...].subsections["<heading text>"]` with its own `text` |
| Heading line numbers | `line` on each section and subsection |

A thematic break (`---`, `***`, `___`) and a fence delimiter line are not content, so a section holding only those is empty. Content inside a fence still counts. Frontmatter that cannot be written as JSON, such as a recursive YAML alias, is reported as a finding at line 1. Headings inside fenced code blocks and HTML comments are ignored. A fence closes only on the same character, at least as many of it as the opener, and at most three spaces of indent, so a three-backtick line inside a four-backtick fence does not close it. `####` and deeper stay inside the text of their parent. If a `##` heading repeats, the first one is validated and the repeat is reported. Run `node scripts/pm-lint.mjs --skill=<name> --artifact=<path> --dump` to print the object for any file.

The schema keys are the template's own heading text, such as `Goals & Success Metrics`. That keeps the schema derivable from the template (REQ-2): to write a schema, list the template's `##` headings in order.

## Strictness: lenient at v1 (OQ-1 = B)

- A required section must be present and non-empty.
- Subsections are free-form. A schema does not require any `###` heading.
- Conditional template sections are optional properties, because structure cannot decide whether their condition holds. For `deliver-prd` that is `Appendix` (only when supporting material exists), `AI Behavior and Evaluation` and `Agent Execution Contract`.
- A schema must declare a non-empty `sections.properties` map and a non-empty `sections.required` list. A schema without them validates nothing, and the validity check reports it as a contract error.
- The three v1 schemas add no other constraint. They do not check the title, the frontmatter or list-item counts, because the template does not require those as sections.
- Tightening a schema is a `schema_version` MAJOR change, made family by family.

## Linting an artifact

```
node scripts/pm-lint.mjs --skill=deliver-prd --artifact=path/to/prd.md
node scripts/pm-lint.mjs --skill=deliver-prd --artifact=library/skill-output-samples/deliver-prd/<sample>.md --sample
node scripts/pm-lint.mjs --skill=deliver-prd --samples
```

Install first: run `npm ci` at the root of a clone, a marketplace copy or an unzipped release before `node scripts/pm-lint.mjs`. The script needs `ajv` and `js-yaml`, which are root dependencies, so the install step needs `package.json` and `package-lock.json` at that root. A release archive carries them only from the release that packages the root npm files; an older archive does not, and the install then fails. Without the install, Node stops with a module-not-found error.

Each finding prints as `path:line: message`. The exit code is 0 when the artifact conforms, 1 on findings, and 2 on a usage or setup error. `--sample` lints only the `## Output` section of a library sample, keeping file line numbers. `--samples` lints every library sample of the skill. It prints the all-samples count as information and the REQ-7 floor (at least one conforming sample) on a separate line. Only the floor sets the exit status. `--dump` prints the mapped object on stdout and the findings on stderr, with the same exit status as a run without it.

## Keeping a schema current (OQ-3)

When a template gains or loses a `##` section, change the schema in the same pull request. Two advisory checks guard the schema files:

- `node scripts/check-schema-validity.mjs` checks that each schema file is well-formed, strict-compilable 2020-12, versioned, and declared by its skill.
- `node scripts/check-schema-validity.mjs --currency` compares section names and order only. It reports a section the schema declares (required or optional) that the template no longer has, a template `##` heading the schema does not declare, and required sections listed in a different order than the template.

The currency check does not see wording changes, subsection changes, or a change to what a section must contain. Those still need a human to update the schema in the same pull request. The required-section order is checked for every skill, and it matters most where the skill declares the order canonical, as `foundation-okr-writer` does.

Both run as advisory steps in `.github/workflows/validation.yml`. The validity check promotes to enforcing once a fourth skill family adopts a schema. The currency check promotes with it.

## Known limits

`pm-lint` reads Markdown with a line-based scanner, not a full Markdown parser. A few constructs can therefore map wrongly:

1. A comment that opens on the `## Output` heading line of a library sample and closes on a later line makes a conforming sample report an unterminated comment.
2. An inline code span that soft-wraps across two lines, or an escaped backtick before a span, can make a `<!--` inside it open a comment and hide the sections after it.
3. The frontmatter size bound counts raw string lengths, not JSON-escaped lengths. Backslash-heavy frontmatter can exceed the intended cap.

`pm-lint` is advisory and opt-in. At worst these limits cause a false finding or an oversized dump. They never block a merge. Replacing the scanner with a Markdown parser (micromark or remark) is planned for v2.37.0.

## Schemas shipped at v1

| Skill | Required sections | Optional sections |
|-------|-------------------|-------------------|
| `deliver-prd` | 9 | `Appendix`, `AI Behavior and Evaluation`, `Agent Execution Contract` |
| `foundation-okr-writer` | 9 | `Disclosure` |
| `measure-experiment-design` | 11 | none |
