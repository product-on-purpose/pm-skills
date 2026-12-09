// Tests for check-memory-state.mjs (state-file shape validator). Issue #268, item 1.
//
// These tests run the validator against fixtures. They prove the validator accepts and
// rejects the shapes below. They do not prove any skill writes a valid file, and nothing
// here enforces write discipline at runtime.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateState, hookView, frontmatterText } from './check-memory-state.mjs';
import { readLocalConfig } from '../hooks/lib/local-config.mjs';

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'memory-state');
const fixture = (n) => readFileSync(path.join(FIX, n), 'utf8');
const has = (r, re) => r.problems.some((p) => re.test(p));

test('every valid fixture passes', () => {
  for (const f of readdirSync(FIX).filter((n) => n.startsWith('valid-'))) {
    const r = validateState(fixture(f));
    assert.deepEqual(r.problems, [], f);
  }
});

test('every malformed fixture fails with at least one problem', () => {
  const bad = readdirSync(FIX).filter((n) => n.startsWith('malformed-'));
  assert.ok(bad.length >= 6);
  for (const f of bad) assert.ok(validateState(fixture(f)).problems.length > 0, f);
});

test('unknown top-level keys and entry fields are allowed and reported, not rejected', () => {
  const r = validateState(fixture('valid-unknown-fields.md'));
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.unknownTop, ['future_top_level_key']);
  assert.deepEqual(r.unknownEntryFields.sort(), ['confidence', 'owner']);
});

test('structural failures name their cause', () => {
  assert.ok(has(validateState(fixture('malformed-no-frontmatter.md')), /no frontmatter/));
  assert.ok(has(validateState(fixture('malformed-unterminated.md')), /no frontmatter/));
  assert.ok(has(validateState(fixture('malformed-bad-yaml.md')), /not valid YAML/));
});

test('a `----` Markdown rule does not close the frontmatter', () => {
  const r = validateState(fixture('malformed-unterminated-rule.md'));
  assert.ok(has(r, /no frontmatter/));
  assert.equal(frontmatterText(fixture('valid-minimal.md')) !== null, true, 'a real closing fence still works');
  assert.equal(frontmatterText('---\nschema: 1\n---   \nbody'), 'schema: 1', 'trailing whitespace after the fence is allowed');
});

test('enum, date, and type failures are each reported', () => {
  const r = validateState(fixture('malformed-missing-and-enums.md'));
  assert.ok(has(r, /`schema` must be the integer 1/));
  assert.ok(has(r, /`phase` must be one of/));
  assert.ok(has(r, /`memory_auto_append` must be the boolean/));
  assert.ok(has(r, /missing required field `provenance`/));
  assert.ok(has(r, /produced must be an ISO date/));
  assert.ok(has(r, /provenance must be one of/));
});

test('the nested auto_append form is rejected because the hook reader cannot parse it', () => {
  assert.ok(has(validateState(fixture('malformed-nested-auto-append.md')), /nested `memory.auto_append`/));
});

test('id, hash, and provenance-edge failures are each reported', () => {
  const r = validateState(fixture('malformed-ids-and-edges.md'));
  assert.ok(has(r, /bare counter/));
  assert.ok(has(r, /dangling edge/));
  assert.ok(has(r, /derived_from cycle/));
  assert.ok(has(r, /duplicates artifacts\[/));
  assert.ok(has(r, /hash must look like sha256/));
  assert.ok(has(r, /hash is present but `path` is not/));
});

test('hash_at_confirm equal to hash is rejected, since its presence is the drift signal', () => {
  const h = 'sha256:' + 'c'.repeat(64);
  const text = `---\nschema: 1\nartifacts:\n  - skill: s\n    title: t\n    produced: 2026-01-01\n    provenance: decision\n    path: a.md\n    hash: ${h}\n    hash_at_confirm: ${h}\n---\n`;
  assert.ok(has(validateState(text), /equals `hash`/));
});

test('a run step may combine EMPTY with WAITING-FOR-CONFIRMATION and rejects invented values', () => {
  assert.deepEqual(validateState(fixture('valid-ledger.md')).problems, []);
  const bad = fixture('valid-ledger.md').replace('result: EMPTY', 'result: REFUSED');
  assert.ok(has(validateState(bad), /result must be one of/));
});

test('legacy entries warn, distinctly from errors, and never fail the file', () => {
  const r = validateState(fixture('valid-legacy-entries.md'));
  assert.deepEqual(r.problems, []);
  assert.ok(r.warnings.some((w) => /no `id`/.test(w)));
  assert.ok(r.warnings.some((w) => /no production `hash`/.test(w)));
  assert.ok(r.warnings.some((w) => /id `draft` is not/.test(w)));
  assert.deepEqual(validateState(fixture('valid-ledger.md')).warnings, []);
});

test('a forward derived_from edge with no cycle is rejected on its own', () => {
  const r = validateState(fixture('malformed-forward-edge.md'));
  assert.equal(r.problems.length, 1);
  assert.match(r.problems[0], /forward edge/);
});

test('every orchestrator outcome in the spec is accepted', () => {
  assert.deepEqual(validateState(fixture('valid-runs-outcomes.md')).problems, []);
});

test('an invalid step_status is rejected independently of result', () => {
  const bad = fixture('valid-runs-outcomes.md').replace('step_status: STOP', 'step_status: HALTED');
  const r = validateState(bad);
  assert.equal(r.problems.length, 1);
  assert.match(r.problems[0], /step_status must be one of/);
});

// ---- Where the shipped hook reader disagrees with the YAML ----------------------------

test('an indented opt-in the hook matches first is reported as read differently', () => {
  // The hook reads true (the nested copy); the YAML top-level value is false or absent.
  for (const f of ['malformed-hook-reads-nested-true.md', 'malformed-hook-reads-nested-true-absent.md',
                   'malformed-hook-reads-indented-root-nested-first.md']) {
    assert.ok(has(validateState(fixture(f)), /`memory_auto_append` is .* in the YAML but the hook reads .*reads it differently/), f);
  }
});

test('folded phase and initiative are reported as read differently by the hook', () => {
  assert.ok(has(validateState(fixture('malformed-folded-phase.md')), /`phase` is "deliver" in the YAML but the hook reads null.*reads it differently/));
  assert.ok(has(validateState(fixture('malformed-folded-initiative.md')), /`active_initiative` is .*reads it differently/));
});

test('a uniformly indented root the hook happens to read correctly is not reported', () => {
  assert.deepEqual(validateState(fixture('valid-indented-root-optin-first.md')).problems, []);
});

test('the validator mirror of the hook reader agrees with readLocalConfig on every fixture', () => {
  for (const f of readdirSync(FIX)) {
    const text = fixture(f);
    const root = mkdtempSync(path.join(tmpdir(), 'memhook-'));
    try {
      mkdirSync(path.join(root, '.claude'));
      writeFileSync(path.join(root, '.claude', 'pm-skills.local.md'), text, 'utf8');
      const real = readLocalConfig(root);
      const mirror = hookView(text);
      for (const k of ['phase', 'active_initiative', 'memory_auto_append']) {
        assert.equal(mirror[k], real[k], f + ' ' + k);
      }
    } finally { rmSync(root, { recursive: true, force: true }); }
  }
});
