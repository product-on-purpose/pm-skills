# Candidate agentskills.io extension: output contracts

Status: DRAFT for maintainer review (REQ-5 of M-40, issue [#258](https://github.com/product-on-purpose/pm-skills/issues/258)). Nothing has been sent upstream. Whether and when to open it is the maintainer's decision (phase 5 of the spec).
Owner: Maintainers
Convention in use: [output-schema-convention.md](output-schema-convention.md)

## Summary

Add an optional way for a skill to declare the shape of the artifact it produces, as a JSON Schema file inside the skill. A consumer, such as a CI job, another skill or an orchestrator, can then check a saved artifact without reading it. The field is optional, and absent means no declared contract.

## Motivation

The agentskills.io specification describes a skill's inputs: its name, description and instructions. It says nothing machine-readable about a skill's outputs. A skill that produces a structured document, such as a requirements document or a plan, documents that structure only in prose and a template.

Three needs follow from that gap:

1. A user wants to ask "is this saved file a valid output of this skill" and get a deterministic answer.
2. A workflow that passes one skill's output to another skill needs a typed edge to check, not a convention.
3. An evaluation harness wants a validity signal that needs no model call.

pm-skills measured that, for its PM artifact types, the section template carries most of the measured value of a skill. A schema is the machine-checkable form of that template.

## Proposal

### Field

An optional key in `SKILL.md` frontmatter, under `metadata`:

```yaml
metadata:
  output_schema: output.schema.json
```

- The value is a relative path to a JSON Schema file, resolved against the skill's `references/` directory.
- If the key is absent, the skill declares no output schema.
- Because the key lives under `metadata`, a consumer that does not know it ignores it, and existing skills stay valid.

### Schema file

- JSON Schema 2020-12.
- The file carries a top-level `schema_version` string (MAJOR.MINOR.PATCH). It is independent of the skill's own version, so a consumer can record which schema version validated an artifact.
- The schema validates an object, not raw Markdown. For Markdown artifacts the extension needs a mapping from document to object.

### Mapping a Markdown artifact to an object

The proposal specifies one default mapping so that two tools produce the same object from the same file:

- Frontmatter becomes `frontmatter`, and the first `#` heading becomes `title`.
- Each `##` heading becomes an entry in `sections`, keyed by its heading text. Each entry carries `line`, `text`, `items` and `subsections`.
- Headings inside code fences and HTML comments are ignored.

The pm-skills reference implementation is `scripts/pm-lint.mjs`, a short Node script with no model calls. A skill whose artifact is JSON or YAML would validate the parsed document directly and need no mapping.

### Conformance and strictness

- A schema is advisory by default: a consumer reports findings and does not block generation. An LLM that writes prose cannot be forced to emit schema-valid output, so the extension is a post-hoc check on a saved artifact.
- Schemas should be lenient at first: require the top-level sections, and leave subsections free-form.

## What this does not do

- It does not judge quality. A schema checks that a section exists and has content. Whether the content is good stays with the skill's own checklist.
- It does not replace the template. The template tells the model what to write, and the schema checks what was saved.
- It does not require any skill to adopt it.

## Evidence from pm-skills

- Three schemas ship in pm-skills: a requirements document, an OKR set and an experiment design.
- Each schema validates the library's own reference output for its skill. At the build date, 4 of 4 requirements documents, 3 of 3 OKR sets and 3 of 3 experiment designs conform.
- A deliberately broken fixture fails with line-referenced findings, so the check detects real structural gaps.

## Open questions for the maintainer

1. Is `metadata.output_schema` the right key, or should the field be top-level? The pm-skills repo moved its own fields under `metadata` to stay inside the specification.
2. Should the Markdown mapping be part of the proposal, or left to tools, with the proposal covering only the declaration and the schema file?
3. Which venue is right: an issue on the specification repository, a pull request, or a discussion first?
