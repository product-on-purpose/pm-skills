// scripts/check-schema-validity.test.mjs - units for check-schema-validity.mjs (M-40, issue #258).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkSkillSchema, checkSkillCurrency } from './check-schema-validity.mjs';

const GOOD_SCHEMA = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'Demo contract',
  schema_version: '1.0.0',
  type: 'object',
  required: ['sections'],
  properties: {
    sections: { type: 'object', required: ['One'], properties: { One: { $ref: '#/$defs/section' }, Two: { $ref: '#/$defs/section' } } },
  },
  $defs: { section: { type: 'object', required: ['text'], properties: { text: { type: 'string', minLength: 1 } } } },
};
const TEMPLATE = '# Demo: x\n\n## One\n\ntext\n\n## Two\n\ntext\n';

function fixture({ declared = 'output.schema.json', schema = GOOD_SCHEMA, template = TEMPLATE, rawSchema } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'schema-validity-'));
  const refs = path.join(root, 'skills', 'demo', 'references');
  mkdirSync(refs, { recursive: true });
  const meta = declared === null ? '' : `  output_schema: ${declared}\n`;
  writeFileSync(path.join(root, 'skills', 'demo', 'SKILL.md'), `---\nname: demo\nmetadata:\n  version: "1.0.0"\n${meta}---\n# Demo\n`);
  if (rawSchema !== undefined) writeFileSync(path.join(refs, 'output.schema.json'), rawSchema);
  else if (schema) writeFileSync(path.join(refs, 'output.schema.json'), JSON.stringify(schema));
  if (template !== null) writeFileSync(path.join(refs, 'TEMPLATE.md'), template);
  return root;
}
const withFixture = (opts, fn) => {
  const root = fixture(opts);
  try { return fn(root); } finally { rmSync(root, { recursive: true, force: true }); }
};

test('a well-formed schema produces no problems', () => {
  assert.deepEqual(withFixture({}, (r) => checkSkillSchema(r, 'demo')), []);
});

test('a skill with no schema and no declaration is skipped', () => {
  assert.deepEqual(withFixture({ declared: null, schema: null }, (r) => checkSkillSchema(r, 'demo')), []);
});

test('a schema file the skill does not declare is reported', () => {
  const p = withFixture({ declared: null }, (r) => checkSkillSchema(r, 'demo'));
  assert.match(p[0], /declares no metadata\.output_schema/);
});

test('a declaration with no file is reported', () => {
  const p = withFixture({ schema: null }, (r) => checkSkillSchema(r, 'demo'));
  assert.match(p[0], /does not exist/);
});

test('a declaration that escapes references/ is reported', () => {
  const p = withFixture({ declared: '../SKILL.md' }, (r) => checkSkillSchema(r, 'demo'));
  assert.match(p[0], /bare \.json file name/);
});

test('invalid JSON is reported', () => {
  const p = withFixture({ rawSchema: '{ not json' }, (r) => checkSkillSchema(r, 'demo'));
  assert.match(p[0], /not valid JSON/);
});

test('a missing or malformed schema_version is reported', () => {
  const noVersion = { ...GOOD_SCHEMA };
  delete noVersion.schema_version;
  assert.ok(withFixture({ schema: noVersion }, (r) => checkSkillSchema(r, 'demo')).some((p) => /schema_version/.test(p)));
  assert.ok(withFixture({ schema: { ...GOOD_SCHEMA, schema_version: '1.0' } }, (r) => checkSkillSchema(r, 'demo')).some((p) => /schema_version/.test(p)));
});

test('the wrong dialect is reported', () => {
  const p = withFixture({ schema: { ...GOOD_SCHEMA, $schema: 'http://json-schema.org/draft-07/schema#' } }, (r) => checkSkillSchema(r, 'demo'));
  assert.ok(p.some((x) => /\$schema must be/.test(x)));
});

test('a required name with no property entry is reported', () => {
  const schema = { ...GOOD_SCHEMA, properties: { sections: { type: 'object', required: ['Ghost'], properties: { One: { type: 'object' } } } } };
  assert.ok(withFixture({ schema }, (r) => checkSkillSchema(r, 'demo')).some((p) => /"Ghost" is required/.test(p)));
});

test('a schema that is not valid 2020-12 fails to compile', () => {
  const schema = { ...GOOD_SCHEMA, properties: { sections: { type: 'nonsense' } } };
  assert.ok(withFixture({ schema }, (r) => checkSkillSchema(r, 'demo')).some((p) => /does not compile/.test(p)));
});

test('currency: a schema that matches its template is current', () => {
  assert.deepEqual(withFixture({}, (r) => checkSkillCurrency(r, 'demo')), []);
});

test('currency: a section added to the template but not the schema is reported', () => {
  const p = withFixture({ template: `${TEMPLATE}\n## Three\n\ntext\n` }, (r) => checkSkillCurrency(r, 'demo'));
  assert.equal(p.length, 1);
  assert.match(p[0], /TEMPLATE\.md has section "Three"/);
});

test('currency: a required section removed from the template is reported', () => {
  const p = withFixture({ template: '# Demo: x\n\n## Two\n\ntext\n' }, (r) => checkSkillCurrency(r, 'demo'));
  assert.ok(p.some((x) => /schema declares section "One"/.test(x)));
});

test('currency: an optional section removed from the template is reported', () => {
  const p = withFixture({ template: '# Demo: x\n\n## One\n\ntext\n' }, (r) => checkSkillCurrency(r, 'demo'));
  assert.ok(p.some((x) => /schema declares section "Two"/.test(x)));
});

test('currency: swapped required sections are reported', () => {
  const schema = { ...GOOD_SCHEMA, properties: { sections: { type: 'object', required: ['One', 'Two'], properties: { One: { type: 'object' }, Two: { type: 'object' } } } } };
  const p = withFixture({ schema, template: '# Demo: x\n\n## Two\n\ntext\n\n## One\n\ntext\n' }, (r) => checkSkillCurrency(r, 'demo'));
  assert.ok(p.some((x) => /different order/.test(x)));
});

test('a schema whose sections map is just { type: object } is a contract error', () => {
  const schema = { ...GOOD_SCHEMA, properties: { sections: { type: 'object' } } };
  const p = withFixture({ schema }, (r) => checkSkillSchema(r, 'demo'));
  assert.ok(p.some((x) => /contract error: properties\.sections must declare/.test(x)));
  assert.ok(p.some((x) => /contract error: properties\.sections\.required/.test(x)));
});

test('a schema with an empty required list is a contract error', () => {
  const schema = { ...GOOD_SCHEMA, properties: { sections: { type: 'object', required: [], properties: { One: { type: 'object' } } } } };
  assert.ok(withFixture({ schema }, (r) => checkSkillSchema(r, 'demo')).some((x) => /required must list at least one/.test(x)));
});

test('currency: a weakened schema cannot be compared and is reported', () => {
  const schema = { ...GOOD_SCHEMA, properties: { sections: { type: 'object' } } };
  assert.match(withFixture({ schema }, (r) => checkSkillCurrency(r, 'demo'))[0], /cannot be compared/);
});

// The repository's own schemas are deliberately NOT asserted here. This file runs under the
// enforcing `npm test`, and the repo-state checks are advisory (OQ-2, OQ-3). CI runs them
// as their own advisory steps in validation.yml.

test('CLI exits 0 on a clean fixture root and 1 on a broken one', () => {
  const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check-schema-validity.mjs');
  const clean = fixture({});
  const root = fixture({ rawSchema: '{ not json' });
  try {
    assert.equal(spawnSync(process.execPath, [script, `--root=${clean}`], { encoding: 'utf8' }).status, 0);
    assert.equal(spawnSync(process.execPath, [script, `--root=${root}`], { encoding: 'utf8' }).status, 1);
  } finally {
    rmSync(clean, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  }
});

// ---- regressions from the second adversarial review ----

test('a schema whose shared text definition lost minLength is reported, through $ref', () => {
  const weak = { ...GOOD_SCHEMA, $defs: { section: { type: 'object', required: ['text'], properties: { text: { type: 'string' } } } } };
  const p = withFixture({ schema: weak }, (r) => checkSkillSchema(r, 'demo'));
  assert.ok(p.some((x) => /accepts an empty "One" section/.test(x)), p.join('\n'));
});

test('the same weakening is caught when the definition is inline rather than a $ref', () => {
  const inline = { ...GOOD_SCHEMA, properties: { sections: { type: 'object', required: ['One'], properties: { One: { type: 'object', required: ['text'], properties: { text: { type: 'string' } } } } } } };
  assert.ok(withFixture({ schema: inline }, (r) => checkSkillSchema(r, 'demo')).some((x) => /accepts an empty "One" section/.test(x)));
});

test('an OKR-shaped schema (nine required sections) with minLength removed reports all nine', () => {
  const names = ['Context', 'Objective', 'Key Results', 'Initiatives as Bets', 'Guardrails and Health Checks', 'Alignment Notes', 'Quality Audit', 'Open Questions', 'Suggested Next Step'];
  const props = Object.fromEntries(names.map((n) => [n, { $ref: '#/$defs/section' }]));
  const mk = (strict) => ({ ...GOOD_SCHEMA, properties: { sections: { type: 'object', required: names, properties: props } }, $defs: { section: { type: 'object', required: ['text'], properties: { text: strict ? { type: 'string', minLength: 1 } : { type: 'string' } } } } });
  assert.deepEqual(withFixture({ schema: mk(true), template: '# T\n' }, (r) => checkSkillSchema(r, 'demo')), []);
  assert.equal(withFixture({ schema: mk(false), template: '# T\n' }, (r) => checkSkillSchema(r, 'demo')).length, 9);
});

test('currency: a duplicate template heading is reported with its template line', () => {
  const p = withFixture({ template: `${TEMPLATE}\n## One\n\nagain\n` }, (r) => checkSkillCurrency(r, 'demo'));
  assert.ok(p.some((x) => /^TEMPLATE\.md line 11: duplicate section "One"/.test(x)), p.join('\n'));
});
