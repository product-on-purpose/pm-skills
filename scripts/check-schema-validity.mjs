#!/usr/bin/env node
// check-schema-validity.mjs - are the skills' output schema FILES well-formed? (M-40, issue #258)
//
// This checks the schemas themselves, not the artifacts. Artifact conformance is pm-lint.mjs.
//
// Usage:
//   node scripts/check-schema-validity.mjs [--root=<dir>]             well-formedness (default)
//   node scripts/check-schema-validity.mjs --currency [--root=<dir>]  schema currency against TEMPLATE.md
//
// Well-formedness, per skill that declares or ships a schema:
//   1. metadata.output_schema and references/output.schema.json agree: one without the other fails
//   2. the declared value is a bare file name inside references/
//   3. the file is JSON, declares the 2020-12 dialect, and compiles in strict mode
//   4. schema_version is a MAJOR.MINOR.PATCH string (REQ-8)
//   5. every name in `required` appears in the matching `properties`, for the artifact and its sections
//   6. contract error: `sections` must declare a non-empty properties map and a non-empty required list
//
// Currency (OQ-3 = A, advisory), per skill with a schema. It compares section NAMES and ORDER only:
//   a section the schema declares, required or optional, must still be an H2 in TEMPLATE.md
//   an H2 in the template must still be a section the schema declares
//   the required sections must appear in the same order in the schema and the template
// It does not see wording changes, subsection changes, or changes to what a section must contain.
// A PR-diff check would run only on pull_request events and would fire on wording-only template edits.
// This content check catches name and order drift on every run, without a base ref.
//
// Exit: 0 = clean (or no schemas), 1 = findings.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, createAjv, splitFrontmatter, mapArtifact } from './pm-lint.mjs';

const DIALECT = 'https://json-schema.org/draft/2020-12/schema';
const SEMVER = /^\d+\.\d+\.\d+$/;

function skillNames(root) {
  const dir = path.join(root, 'skills');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
}

function declaredSchema(root, skill) {
  const skillFile = path.join(root, 'skills', skill, 'SKILL.md');
  if (!existsSync(skillFile)) return undefined;
  return splitFrontmatter(readFileSync(skillFile, 'utf8')).frontmatter?.metadata?.output_schema;
}

function missingRequired(node, where, problems) {
  if (!node || !Array.isArray(node.required)) return;
  for (const name of node.required) {
    if (!node.properties || !(name in node.properties)) problems.push(`${where}: "${name}" is required but has no entry in properties`);
  }
}

/**
 * Behavioral check: a schema must reject a section whose text is empty. Build the smallest mapped
 * object that has every required section with text, confirm it conforms, then empty each required
 * section's text in turn and confirm the schema now rejects it. Ajv resolves $ref, so a shared
 * `text` definition is exercised exactly as pm-lint exercises it.
 */
export function checkEmptySectionsRejected(schema, validate, required) {
  const make = () => ({
    title: 'x',
    sections: Object.fromEntries(required.map((n) => [n, { line: 1, text: 'x', items: [], subsections: {} }])),
  });
  const base = make();
  if (schema.properties?.title === undefined) delete base.title;
  if (!validate(base)) return ['cannot verify the non-empty rule: the schema rejects a minimal object that has every required section with text'];
  const problems = [];
  for (const name of required) {
    const probe = make();
    if (schema.properties?.title === undefined) delete probe.title;
    probe.sections[name].text = '';
    if (validate(probe)) problems.push(`the schema accepts an empty "${name}" section; required sections must have non-empty text`);
  }
  return problems;
}

/** Well-formedness problems for one skill. Returns [] when it declares nothing and ships nothing. */
export function checkSkillSchema(root, skill) {
  const problems = [];
  const declared = declaredSchema(root, skill);
  const conventional = path.join(root, 'skills', skill, 'references', 'output.schema.json');
  const hasFile = existsSync(conventional);
  if (declared === undefined && !hasFile) return problems;
  if (declared === undefined) return [`references/output.schema.json exists but SKILL.md declares no metadata.output_schema`];
  if (typeof declared !== 'string' || declared !== path.basename(declared) || !declared.endsWith('.json')) {
    return [`metadata.output_schema must be a bare .json file name inside references/ (found ${JSON.stringify(declared)})`];
  }
  const file = path.join(root, 'skills', skill, 'references', declared);
  if (!existsSync(file)) return [`metadata.output_schema names references/${declared}, which does not exist`];

  let schema;
  try { schema = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { return [`references/${declared} is not valid JSON (${e.message})`]; }
  if (schema.$schema !== DIALECT) problems.push(`$schema must be ${DIALECT}`);
  if (typeof schema.schema_version !== 'string' || !SEMVER.test(schema.schema_version)) {
    problems.push(`schema_version must be a MAJOR.MINOR.PATCH string (found ${JSON.stringify(schema.schema_version)})`);
  }
  if (typeof schema.title !== 'string' || !schema.title.trim()) problems.push('title is missing');
  if (schema.type !== 'object') problems.push('type must be "object"');
  missingRequired(schema, 'top level', problems);
  const sectionsDef = schema.properties?.sections;
  if (!sectionsDef || typeof sectionsDef.properties !== 'object' || sectionsDef.properties === null || !Object.keys(sectionsDef.properties).length) {
    problems.push('contract error: properties.sections must declare a non-empty properties map, or the schema validates nothing');
  }
  if (!sectionsDef || !Array.isArray(sectionsDef.required) || !sectionsDef.required.length) {
    problems.push('contract error: properties.sections.required must list at least one required section');
  }
  missingRequired(sectionsDef, 'sections', problems);
  let validate;
  try {
    validate = createAjv().compile(schema);
  } catch (e) {
    problems.push(`does not compile as a strict 2020-12 schema (${e.message})`);
  }
  if (validate && sectionsDef && Array.isArray(sectionsDef.required) && sectionsDef.required.length) {
    problems.push(...checkEmptySectionsRejected(schema, validate, sectionsDef.required));
  }
  return problems;
}

/** Currency problems for one skill: schema sections versus the template's H2 headings. */
export function checkSkillCurrency(root, skill) {
  const declared = declaredSchema(root, skill);
  if (typeof declared !== 'string') return [];
  const schemaFile = path.join(root, 'skills', skill, 'references', declared);
  const templateFile = path.join(root, 'skills', skill, 'references', 'TEMPLATE.md');
  if (!existsSync(schemaFile)) return [];
  if (!existsSync(templateFile)) return ['the skill ships a schema but references/TEMPLATE.md does not exist'];
  let schema;
  try { schema = JSON.parse(readFileSync(schemaFile, 'utf8')); } catch { return []; }
  const sections = schema.properties?.sections;
  if (!sections?.properties || !Array.isArray(sections.required) || !sections.required.length) {
    return ['the schema declares no section map or no required sections, so it cannot be compared with the template'];
  }
  const mapped = mapArtifact(readFileSync(templateFile, 'utf8'));
  const templateOrder = Object.keys(mapped.sections);
  const inTemplate = new Set(templateOrder);
  // A duplicate heading means an artifact that follows the template faithfully fails pm-lint.
  const problems = mapped.problems.map((p) => `TEMPLATE.md line ${p.line}: ${p.message}`);
  // Every section the schema declares, required or optional, must still be a template H2.
  for (const name of Object.keys(sections.properties)) {
    if (!inTemplate.has(name)) problems.push(`schema declares section "${name}", which TEMPLATE.md no longer has`);
  }
  // Every template H2 must be a section the schema declares.
  for (const name of templateOrder) {
    if (!(name in sections.properties)) problems.push(`TEMPLATE.md has section "${name}", which the schema does not know; update the schema in the same change`);
  }
  // The schema lists required sections in template order, so a reorder in either file shows up here.
  const templateRequired = templateOrder.filter((n) => sections.required.includes(n));
  const schemaRequired = sections.required.filter((n) => inTemplate.has(n));
  if (templateRequired.join('\u0000') !== schemaRequired.join('\u0000')) {
    problems.push(`required sections are in a different order: template [${templateRequired.join(', ')}] versus schema [${schemaRequired.join(', ')}]`);
  }
  return problems;
}

function main(argv) {
  const rootArg = argv.find((a) => a.startsWith('--root='));
  const root = rootArg ? path.resolve(rootArg.slice(7)) : REPO_ROOT;
  const currency = argv.includes('--currency');
  const check = currency ? checkSkillCurrency : checkSkillSchema;
  const checked = [];
  const failures = [];
  for (const skill of skillNames(root)) {
    if (declaredSchema(root, skill) === undefined && !existsSync(path.join(root, 'skills', skill, 'references', 'output.schema.json'))) continue;
    checked.push(skill);
    const problems = check(root, skill);
    if (problems.length) failures.push({ skill, problems });
  }
  console.log(`=== Output Schema ${currency ? 'Currency' : 'Validity'} Check ===`);
  console.log(`skills with an output schema: ${checked.length}${checked.length ? ` (${checked.join(', ')})` : ''}`);
  if (!failures.length) {
    console.log(currency ? '\nPASS: every schema matches its template headings.' : '\nPASS: every output schema is well-formed.');
    return 0;
  }
  console.log(`\nFAIL: ${failures.length} skill(s) with findings:`);
  for (const f of failures) {
    console.log(`  ${f.skill}:`);
    for (const p of f.problems) console.log(`    - ${p}`);
  }
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
