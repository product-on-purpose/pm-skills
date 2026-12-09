// scripts/pm-lint.test.mjs - units and fixtures for pm-lint.mjs (M-40, issue #258).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mapArtifact, extractSampleOutput, lintText, lintFile, loadSkillSchema, REPO_ROOT } from './pm-lint.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VALID = path.join(HERE, 'fixtures', 'pm-lint', 'prd-valid.md');
const BROKEN = path.join(HERE, 'fixtures', 'pm-lint', 'prd-broken.md');
const FAMILIES = ['deliver-prd', 'foundation-okr-writer', 'measure-experiment-design'];

function cli(...args) {
  const r = spawnSync(process.execPath, [path.join(HERE, 'pm-lint.mjs'), ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

// ---- mapArtifact: the Markdown-to-object mapping ----

test('mapArtifact maps frontmatter, title, sections, items and subsections with file line numbers', () => {
  const text = ['---', 'artifact: prd', '---', '', '# PRD: X', '', '## A', '', '- one', '2. two', '', '### Sub', '', 'body', '', '## B', 'text'].join('\n');
  const o = mapArtifact(text);
  assert.deepEqual(o.frontmatter, { artifact: 'prd' });
  assert.equal(o.title, 'PRD: X');
  assert.equal(o.sections.A.line, 7);
  assert.deepEqual(o.sections.A.items, ['one', 'two']);
  assert.equal(o.sections.A.subsections.Sub.line, 12);
  assert.equal(o.sections.A.subsections.Sub.text, 'body');
  assert.ok(o.sections.A.text.includes('body'), 'section text includes its subsections');
  assert.equal(o.sections.B.line, 16);
});

test('mapArtifact ignores headings inside fenced code and HTML comments, and keeps comment lines stable', () => {
  const text = ['# T', '## Real', '```', '## Fake', '```', '<!--', '## Commented', '-->', '## After'].join('\r\n');
  const o = mapArtifact(text);
  assert.deepEqual(Object.keys(o.sections), ['Real', 'After']);
  assert.equal(o.sections.After.line, 9);
  assert.equal(o.sections.Real.text.includes('Commented'), false);
});

test('mapArtifact reports a duplicate section and validates the first one', () => {
  const o = mapArtifact('# T\n## A\none\n## A\ntwo\n');
  assert.equal(o.sections.A.text, 'one');
  assert.equal(o.problems.length, 1);
  assert.equal(o.problems[0].line, 4);
});

// ---- extractSampleOutput ----

test('extractSampleOutput returns an unfenced Output section with the right offset', () => {
  const r = extractSampleOutput('# Sample\n\n## Prompt\n\nask\n\n## Output\n\n# PRD: X\n\n## Overview\ntext\n');
  assert.ok(r.text.startsWith('\n# PRD: X'));
  assert.equal(r.offset, 7);
  assert.equal(mapArtifact(r.text, r.offset).sections.Overview.line, 11);
});

test('extractSampleOutput unwraps a markdown fence and survives a nested fence', () => {
  const text = ['## Output', '', '```markdown', '# OKR Set: X', '## Context', '```js', 'x', '```', 'after', '```', 'tail'].join('\n');
  const r = extractSampleOutput(text);
  assert.equal(r.text.split('\n').at(-1), 'after');
  assert.equal(r.offset, 3);
});

test('extractSampleOutput returns null without an Output heading', () => {
  assert.equal(extractSampleOutput('# no output here\n'), null);
});

// ---- the schema checks ----

test('the valid PRD fixture conforms', () => {
  const r = lintFile(REPO_ROOT, 'deliver-prd', VALID);
  assert.deepEqual(r.diagnostics, []);
  assert.equal(r.schemaVersion, loadSkillSchema(REPO_ROOT, 'deliver-prd').schema.schema_version, 'reports whatever version the schema declares');
});

test('the broken PRD fixture reports each problem with a line number', () => {
  const r = lintFile(REPO_ROOT, 'deliver-prd', BROKEN);
  const messages = r.diagnostics.map((d) => `${d.line}: ${d.message}`);
  assert.equal(r.diagnostics.length, 2,messages.join('\n'));
  assert.ok(messages.some((m) => /missing required section "## Scope"/.test(m)));
  assert.ok(messages.some((m) => /section "Open Questions" is empty/.test(m)));
  const empty = r.diagnostics.find((d) => /Open Questions/.test(d.message));
  assert.equal(empty.line, 54, 'points at the heading of the empty section');
});

test('an OKR set missing a required section fails, and the optional Disclosure section may be absent', () => {
  const { schema } = loadSkillSchema(REPO_ROOT, 'foundation-okr-writer');
  const sections = ['Context', 'Objective', 'Key Results', 'Initiatives as Bets', 'Guardrails and Health Checks', 'Alignment Notes', 'Quality Audit', 'Open Questions', 'Suggested Next Step'];
  const doc = (omit) => ['# OKR Set: Team, Q1', ...sections.filter((s) => s !== omit).map((s) => `## ${s}\n\ntext\n`)].join('\n');
  assert.deepEqual(lintText(schema, doc(null)).diagnostics, []);
  const bad = lintText(schema, doc('Quality Audit'));
  assert.equal(bad.diagnostics.length, 1);
  assert.match(bad.diagnostics[0].message, /missing required section "## Quality Audit"/);
});

// ---- the CLI ----

test('CLI exits 0 on the valid fixture and 1 on the broken one', () => {
  const ok = cli('--skill=deliver-prd', `--artifact=${VALID}`);
  assert.equal(ok.code, 0, ok.out + ok.err);
  assert.match(ok.out, /conforms to the deliver-prd output schema v\d+\.\d+\.\d+/);
  const bad = cli('--skill=deliver-prd', `--artifact=${BROKEN}`);
  assert.equal(bad.code, 1);
  assert.match(bad.out, /prd-broken\.md:\d+: missing required section "## Scope"/);
  assert.match(bad.out, /FAIL: 2 problem\(s\)/);
});

test('CLI exits 2 on a missing skill, a skill with no schema, and missing arguments', () => {
  assert.equal(cli('--skill=no-such-skill', `--artifact=${VALID}`).code, 2);
  assert.equal(cli('--skill=define-hypothesis', `--artifact=${VALID}`).code, 2);
  assert.equal(cli('--skill=deliver-prd').code, 2);
});

test('CLI --dump keeps the object on stdout, the findings on stderr, and the same exit status', () => {
  const ok = cli('--skill=deliver-prd', `--artifact=${VALID}`, '--dump');
  assert.equal(ok.code, 0);
  assert.equal(JSON.parse(ok.out).title, 'PRD: Saved Searches');
  const bad = cli('--skill=deliver-prd', `--artifact=${BROKEN}`, '--dump');
  assert.equal(bad.code, 1);
  assert.ok(JSON.parse(bad.out).sections, 'stdout is still pure JSON');
  assert.match(bad.err, /missing required section "## Scope"/);
});

// ---- regressions from the second adversarial review ----

const tmpRoots = [];
// A throwaway repository root with one skill and a schema whose version this test controls.
function demoRoot(version) {
  const root = mkdtempSync(path.join(tmpdir(), 'pm-lint-'));
  tmpRoots.push(root);
  mkdirSync(path.join(root, 'skills', 'demo', 'references'), { recursive: true });
  writeFileSync(path.join(root, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\nmetadata:\n  output_schema: output.schema.json\n---\n# Demo\n');
  const section = { $ref: '#/$defs/section' };
  writeFileSync(path.join(root, 'skills', 'demo', 'references', 'output.schema.json'), JSON.stringify({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'Demo',
    schema_version: version,
    type: 'object',
    required: ['sections'],
    properties: { sections: { type: 'object', required: ['One'], properties: { One: section } } },
    $defs: { section: { type: 'object', required: ['text'], properties: { text: { type: 'string', minLength: 1 } } } },
  }));
  mkdirSync(path.join(root, 'library', 'skill-output-samples', 'demo'), { recursive: true });
  return root;
}
test.after(() => { for (const r of tmpRoots) rmSync(r, { recursive: true, force: true }); });

test('the reported schema version is the one the schema declares (controlled fixture, not the live schema)', () => {
  const root = demoRoot('7.3.9');
  const file = path.join(root, 'a.md');
  writeFileSync(file, '# Demo\n\n## One\n\ncontent\n');
  const ok = cli(`--root=${root}`, '--skill=demo', `--artifact=${file}`);
  assert.equal(ok.code, 0);
  assert.match(ok.out, /output schema v7\.3\.9/);
  writeFileSync(file, '# Demo\n');
  const bad = cli(`--root=${root}`, '--skill=demo', `--artifact=${file}`);
  assert.equal(bad.code, 1);
  assert.match(bad.out, /output schema v7\.3\.9/);
});

test('a divider, an empty fence pair or a divider inside an otherwise empty section is not content', () => {
  const { schema } = loadSkillSchema(REPO_ROOT, 'deliver-prd');
  const sections = ['Overview', 'Goals & Success Metrics', 'User Stories', 'Scope', 'Solution Design', 'Technical Considerations', 'Dependencies & Risks', 'Timeline & Milestones', 'Open Questions'];
  const doc = (scope) => ['# PRD: X', ...sections.map((n) => (n === 'Scope' ? `## Scope\n\n${scope}\n` : `## ${n}\n\ntext\n`))].join('\n');
  for (const empty of ['---', '***', '___', '- - -', '```\n```', '~~~\n~~~', '---\n\n```text\n```\n']) {
    const d = lintText(schema, doc(empty)).diagnostics;
    assert.equal(d.length, 1, `divider/fence-only body ${JSON.stringify(empty)} should be empty`);
    assert.match(d[0].message, /section "Scope" is empty/);
  }
  assert.deepEqual(lintText(schema, doc('```\nreal fenced content\n```')).diagnostics, [], 'fenced content still counts');
  assert.deepEqual(lintText(schema, doc('```\n---\n```')).diagnostics, [], 'a divider inside a fence is fenced content');
  assert.deepEqual(lintText(schema, doc('---\n\nSome words')).diagnostics, []);
});

test('extractSampleOutput ignores a quoted "## Output" inside a fenced Prompt', () => {
  const text = ['# Sample', '', '## Prompt', '', '```', '## Output', 'not the real one', '```', '', '## Output', '', '````markdown', '# PRD: X', '## Scope', 'body', '````'].join('\n');
  const r = extractSampleOutput(text);
  assert.ok(r.text.startsWith('# PRD: X'), r.text);
  assert.equal(mapArtifact(r.text, r.offset).sections.Scope.line, 14);
  const commented = extractSampleOutput(['<!--', '## Output', '-->', '## Output', '# PRD: Y'].join('\n'));
  assert.equal(commented.offset, 4);
});

test('frontmatter that cannot become JSON is a finding, with and without --dump', () => {
  const root = demoRoot('1.0.0');
  const file = path.join(root, 'cyc.md');
  writeFileSync(file, '---\nmeta: &a\n  self: *a\n---\n# Demo\n\n## One\n\ncontent\n');
  const plain = cli(`--root=${root}`, '--skill=demo', `--artifact=${file}`);
  const dumped = cli(`--root=${root}`, '--skill=demo', `--artifact=${file}`, '--dump');
  assert.equal(plain.code, 1, plain.out + plain.err);
  assert.equal(dumped.code, 1, dumped.out + dumped.err);
  assert.match(plain.out, /cyc\.md:1: frontmatter cannot be represented as JSON/);
  assert.match(dumped.err, /frontmatter cannot be represented as JSON/);
  assert.ok(JSON.parse(dumped.out).sections.One, 'stdout is still pure JSON');
});

test('--samples sets its exit status by the one-sample floor, not by every sample', () => {
  const root = demoRoot('1.0.0');
  const dir = path.join(root, 'library', 'skill-output-samples', 'demo');
  writeFileSync(path.join(dir, 'good.md'), '## Output\n\n# Demo\n\n## One\n\ncontent\n');
  writeFileSync(path.join(dir, 'stale.md'), '## Output\n\n# Demo\n');
  const some = cli(`--root=${root}`, '--skill=demo', '--samples');
  assert.equal(some.code, 0, some.out);
  assert.match(some.out, /1\/2 library samples conform/);
  assert.match(some.out, /floor \(at least 1 conforming sample\): met/);
  writeFileSync(path.join(dir, 'good.md'), '## Output\n\n# Demo\n');
  const none = cli(`--root=${root}`, '--skill=demo', '--samples');
  assert.equal(none.code, 1);
  assert.match(none.out, /floor .*NOT met/);
});

// ---- regressions from the first adversarial review ----

const prdSchema = () => loadSkillSchema(REPO_ROOT, 'deliver-prd').schema;
const VALID_TEXT = readFileSync(VALID, 'utf8');

test('a complete PRD with no Appendix conforms (Appendix is conditional in the skill)', () => {
  const noAppendix = VALID_TEXT.slice(0, VALID_TEXT.indexOf('## Appendix'));
  assert.ok(!noAppendix.includes('Appendix'));
  assert.deepEqual(lintText(prdSchema(), noAppendix).diagnostics, []);
});

test('an outline of bare subsection headings does not count as content', () => {
  const { schema } = loadSkillSchema(REPO_ROOT, 'measure-experiment-design');
  const names = ['Overview', 'Hypothesis', 'Background', 'Variants', 'Metrics', 'Sample Size & Duration', 'Audience Targeting', 'Success Criteria', 'Risks & Mitigations', 'Implementation Notes', 'References'];
  const doc = (variants) => ['# Experiment Design: X', ...names.map((n) => (n === 'Variants' ? variants : `## ${n}\n\ntext\n`))].join('\n');
  assert.deepEqual(lintText(schema, doc('## Variants\n\n### Control (A)\n\nstays as is\n\n### Treatment (B)\n\nnew flow\n')).diagnostics, []);
  const bad = lintText(schema, doc('## Variants\n\n### Control (A)\n\n### Treatment (B)\n'));
  assert.equal(bad.diagnostics.length, 1);
  assert.match(bad.diagnostics[0].message, /section "Variants" is empty/);
});

test('a 3-backtick line inside a 4-backtick fence does not close it', () => {
  const text = ['# T', '## Real', '````markdown', '## Fake', '```', '## AlsoFake', '```', '````', '## After'].join('\n');
  assert.deepEqual(Object.keys(mapArtifact(text).sections), ['Real', 'After']);
});

test('a tilde fence is not closed by backticks, and a shorter closer does not close a longer opener', () => {
  const text = ['# T', '~~~~', '## Fake', '```', '~~~', '## StillFake', '~~~~', '## Real'].join('\n');
  assert.deepEqual(Object.keys(mapArtifact(text).sections), ['Real']);
});

test('extractSampleOutput honors a 4-backtick outer fence around 3-backtick blocks', () => {
  const text = ['## Output', '', '````markdown', '# PRD: X', '## Scope', '```js', 'x', '```', 'after', '````', 'tail'].join('\n');
  const r = extractSampleOutput(text);
  assert.equal(r.text.split('\n').at(-1), 'after');
});

test('a library-sample wrapper lints only its Output section', () => {
  const wrapped = ['---', 'artifact: prd', '---', '', '# Sample', '', '## Prompt', '', 'ask', '', '## Output', '', VALID_TEXT.replace(/^---[\s\S]*?---\n/, '')].join('\n');
  const r = extractSampleOutput(wrapped);
  assert.deepEqual(lintText(prdSchema(), r.text, r.offset).diagnostics, []);
});

for (const skill of ['deliver-prd', 'foundation-okr-writer', 'measure-experiment-design']) {
  test(`${skill}: a document built from the schema's required sections conforms, and dropping any one fails`, () => {
    const { schema } = loadSkillSchema(REPO_ROOT, skill);
    const required = schema.properties.sections.required;
    assert.ok(required.length >= 9, 'the schema requires the full section list');
    const doc = (omit) => ['# Title: x', ...required.filter((n) => n !== omit).map((n) => `## ${n}\n\ntext\n`)].join('\n');
    assert.deepEqual(lintText(schema, doc(null)).diagnostics, []);
    for (const name of required) {
      const d = lintText(schema, doc(name)).diagnostics;
      assert.equal(d.length, 1, `${skill} without ${name}`);
      assert.match(d[0].message, new RegExp(`missing required section "## ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
    }
  });
}
