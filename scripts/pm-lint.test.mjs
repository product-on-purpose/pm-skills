// scripts/pm-lint.test.mjs - units and fixtures for pm-lint.mjs (M-40, issue #258).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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
  assert.equal(r.schemaVersion, '1.0.0');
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
  assert.match(ok.out, /conforms to the deliver-prd output schema v1\.0\.0/);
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
