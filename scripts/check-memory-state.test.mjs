// Tests for check-memory-state.mjs (state-file shape) and memory-state-merge.mjs
// (reference merge procedure). Issue #268, items 1 and 2.
//
// What the interleaving tests PROVE: the reference procedure, followed as written, loses
// nothing when two sessions overlap, and the harness can tell (a control shows a naive
// whole-file write DOES lose an entry).
// What they do NOT prove: that any agent follows the procedure, or that two processes
// writing at the same instant are safe. Nothing in this repo writes the state file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';
import { getField, splitFrontmatter } from '../hooks/lib/frontmatter.mjs';
import { parseLocalConfig, isAutoAppendEnabled } from '../hooks/lib/local-config.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync, readdirSync, statSync, chmodSync, chownSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateState } from './check-memory-state.mjs';
import { readSnapshot, appendArtifact, insertEntry, newArtifactId } from './memory-state-merge.mjs';

const FIX = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'memory-state');
const fixture = (n) => readFileSync(path.join(FIX, n), 'utf8');
const has = (r, re) => r.problems.some((p) => re.test(p));

// ---- Item 1: shape validation against fixtures --------------------------------------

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

// ---- Item 2: reference merge procedure and interleaved writers ------------------------

function workspace(content) {
  const root = mkdtempSync(path.join(tmpdir(), 'memstate-'));
  mkdirSync(path.join(root, '.claude'));
  const file = path.join(root, '.claude', 'pm-skills.local.md');
  writeFileSync(file, content, 'utf8');
  return { root, file, done: () => rmSync(root, { recursive: true, force: true }) };
}
const entry = (skill, id) => ({ id, skill, title: skill + ' output', produced: '2026-08-07', provenance: 'interpretation' });
const idsIn = (text) => [...text.matchAll(/^\s*- id: "?([^"\s]+)"?\s*$/gm)].map((m) => m[1]);

test('two overlapping sessions: the stale writer is refused, re-proposes, and nothing is lost', () => {
  const ws = workspace(fixture('valid-unknown-fields.md'));
  try {
    // Both sessions read the same file and draft a proposal.
    const readA = readSnapshot(ws.file);
    const readB = readSnapshot(ws.file);
    const a = entry('discover-interview-synthesis', 'a-20260807-aaaa');
    const b = entry('deliver-prd', 'a-20260807-bbbb');

    // A confirms first and commits.
    assert.equal(appendArtifact(ws.file, a, { baseDigest: readA.digest }).status, 'written');

    // B confirms later. Its read is stale, so the write is refused and the file is untouched.
    const afterA = readFileSync(ws.file, 'utf8');
    const refused = appendArtifact(ws.file, b, { baseDigest: readB.digest });
    assert.equal(refused.status, 'changed');
    assert.equal(readFileSync(ws.file, 'utf8'), afterA);

    // B re-proposes against current state and commits.
    const fresh = readSnapshot(ws.file);
    assert.equal(appendArtifact(ws.file, b, { baseDigest: fresh.digest }).status, 'written');

    const final = readFileSync(ws.file, 'utf8');
    assert.deepEqual(idsIn(final).sort(), ['a-20260807-aaaa', 'a-20260807-bbbb']);
    assert.ok(final.includes('Q3 grading'), 'the pre-existing entry survives');
    assert.deepEqual(validateState(final).problems, []);
  } finally { ws.done(); }
});

test('control: a naive whole-file write from a stale read DOES lose an entry', () => {
  // This is the failure the discipline exists to prevent. If this control stopped losing
  // data, the interleaving test above would no longer be evidence of anything.
  const ws = workspace(fixture('valid-unknown-fields.md'));
  try {
    const readA = readSnapshot(ws.file);
    const readB = readSnapshot(ws.file);
    writeFileSync(ws.file, insertEntry(readA.text, entry('a', 'a-20260807-aaaa')), 'utf8');
    writeFileSync(ws.file, insertEntry(readB.text, entry('b', 'a-20260807-bbbb')), 'utf8');
    assert.deepEqual(idsIn(readFileSync(ws.file, 'utf8')), ['a-20260807-bbbb']);
  } finally { ws.done(); }
});

test('three sessions, each retrying on refusal, all land exactly once', () => {
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    const sessions = ['a-20260807-0001', 'a-20260807-0002', 'a-20260807-0003'].map((id) => ({
      e: entry('s-' + id, id), base: readSnapshot(ws.file).digest, done: false,
    }));
    for (let round = 0; round < 5 && sessions.some((s) => !s.done); round++) {
      for (const s of sessions.filter((x) => !x.done)) {
        const r = appendArtifact(ws.file, s.e, { baseDigest: s.base });
        if (r.status === 'written') s.done = true;
        else { assert.equal(r.status, 'changed'); s.base = r.current.digest; }
      }
    }
    assert.ok(sessions.every((s) => s.done));
    assert.deepEqual(idsIn(readFileSync(ws.file, 'utf8')).sort(), sessions.map((s) => s.e.id).sort());
  } finally { ws.done(); }
});

test('a write preserves unknown fields, comments, the Decisions body, and every other byte', () => {
  const original = fixture('valid-ledger.md').replace('artifacts:', '# keep this comment\nunknown_top: [x]\nartifacts:');
  const ws = workspace(original);
  try {
    const snap = readSnapshot(ws.file);
    assert.equal(appendArtifact(ws.file, entry('deliver-prd', 'a-20260808-cccc'), { baseDigest: snap.digest }).status, 'written');
    const after = readFileSync(ws.file, 'utf8');
    const removed = original.split('\n').filter((l) => !after.split('\n').includes(l));
    assert.deepEqual(removed, [], 'no original line was altered or dropped');
    assert.ok(after.includes('# keep this comment') && after.includes('unknown_top: [x]'));
    assert.ok(after.includes('- 2026-08-07: ship onboarding v2'));
    assert.ok(after.indexOf('a-20260808-cccc') < after.indexOf('a-20260807-b17c'), 'newest first');
  } finally { ws.done(); }
});

test('CRLF files stay CRLF, and artifacts: [] and a missing key are both handled', () => {
  for (const base of ['---\r\nschema: 1\r\nartifacts: []\r\n---\r\n\r\nbody\r\n', '---\r\nschema: 1\r\n---\r\n\r\nbody\r\n']) {
    const ws = workspace(base);
    try {
      const snap = readSnapshot(ws.file);
      assert.equal(appendArtifact(ws.file, entry('deliver-prd', 'a-20260808-dddd'), { baseDigest: snap.digest }).status, 'written');
      const after = readFileSync(ws.file, 'utf8');
      assert.ok(!/(?<!\r)\n/.test(after), 'no bare LF introduced');
      assert.deepEqual(validateState(after).problems, []);
      assert.deepEqual(idsIn(after), ['a-20260808-dddd']);
    } finally { ws.done(); }
  }
});

test('an absent state file is left absent, and an entry that would make the file invalid is refused', () => {
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    rmSync(ws.file);
    assert.equal(appendArtifact(ws.file, entry('x', 'a-20260808-eeee'), { baseDigest: 'sha256:0' }).status, 'no-state-file');
    writeFileSync(ws.file, fixture('valid-minimal.md'), 'utf8');
    const snap = readSnapshot(ws.file);
    const r = appendArtifact(ws.file, { ...entry('x', 'a-20260808-eeee'), provenance: 'guess' }, { baseDigest: snap.digest });
    assert.equal(r.status, 'invalid');
    assert.equal(readFileSync(ws.file, 'utf8'), snap.text);
  } finally { ws.done(); }
});

test('generated ids carry a date prefix and a random suffix, never a bare counter', () => {
  const a = newArtifactId(new Date('2026-08-07T12:00:00Z'));
  assert.match(a, /^a-20260807-[0-9a-f]{6}$/);
  assert.notEqual(a, newArtifactId(new Date('2026-08-07T12:00:00Z')));
});

// ---- Review round 1 additions ---------------------------------------------------------

test('a nested memory_auto_append true never disagrees with the top-level value the hook reads', () => {
  for (const f of ['valid-nested-auto-append-top-false.md', 'valid-nested-auto-append-absent.md']) {
    assert.deepEqual(validateState(fixture(f)).problems, [], f);
  }
});

test('the validator catches the old indented-match hook behavior as an opt-in mismatch', () => {
  // `legacy` reproduces the pre-fix reader, which matched an indented key.
  const legacy = (text) => {
    const v = getField(splitFrontmatter(text), 'memory_auto_append');
    return v === null ? {} : { memory_auto_append: v === 'true' };
  };
  for (const f of ['valid-nested-auto-append-top-false.md', 'valid-nested-auto-append-absent.md']) {
    assert.ok(has(validateState(fixture(f), { parseConfig: legacy }), /the hook reads true/), f);
  }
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

const COMMENTED_EMPTY = '---\nschema: 1\nartifacts: [] # newest first\n---\n\nbody\n';
const COMMENTED_FULL = '---\nschema: 1\nartifacts: # newest first\n  - id: a-20260801-0001\n    skill: s\n    title: "kept"\n    produced: 2026-08-01\n    provenance: decision\n---\n\nbody\n';

test('appending to a commented empty or populated artifacts list keeps the comment and the entries', () => {
  for (const [base, expectIds] of [[COMMENTED_EMPTY, ['a-20260808-ffff']], [COMMENTED_FULL, ['a-20260808-ffff', 'a-20260801-0001']]]) {
    const ws = workspace(base);
    try {
      const snap = readSnapshot(ws.file);
      const r = appendArtifact(ws.file, entry('deliver-prd', 'a-20260808-ffff'), { baseDigest: snap.digest });
      assert.equal(r.status, 'written', JSON.stringify(r));
      const after = readFileSync(ws.file, 'utf8');
      assert.ok(after.includes('# newest first'));
      assert.equal((after.match(/^artifacts:/gm) || []).length, 1, 'no second artifacts key');
      assert.deepEqual(idsIn(after), expectIds);
    } finally { ws.done(); }
  }
});

test('nested mappings and typed arrays in a new entry round-trip to what the caller supplied', () => {
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    const extra = { review: { approved: true, by: ['a', 'b'] }, scores: [1, 2.5], flag: false, note: 'has: colon # and hash' };
    const snap = readSnapshot(ws.file);
    const e = { ...entry('deliver-prd', 'a-20260808-9999'), ...extra };
    assert.equal(appendArtifact(ws.file, e, { baseDigest: snap.digest }).status, 'written');
    const text = readFileSync(ws.file, 'utf8');
    const back = yaml.load(/^---\r?\n([\s\S]*?)\r?\n---/.exec(text)[1]).artifacts[0];
    for (const [k, v] of Object.entries(extra)) assert.deepEqual(back[k], v, k);
  } finally { ws.done(); }
});

test('a new write without a conforming id is refused', () => {
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    const snap = readSnapshot(ws.file);
    for (const id of [undefined, 'draft', 'a-0001']) {
      const r = appendArtifact(ws.file, { ...entry('x', id), id }, { baseDigest: snap.digest });
      assert.equal(r.status, 'invalid');
    }
  } finally { ws.done(); }
});

test('POSIX: replacing a 0600 ledger keeps it 0600', { skip: process.platform === 'win32' }, () => {
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    chmodSync(ws.file, 0o600);
    const snap = readSnapshot(ws.file);
    assert.equal(appendArtifact(ws.file, entry('deliver-prd', 'a-20260808-1234'), { baseDigest: snap.digest }).status, 'written');
    assert.equal(statSync(ws.file).mode & 0o777, 0o600);
    assert.deepEqual(readdirSync(path.dirname(ws.file)), ['pm-skills.local.md'], 'no temp file left behind');
  } finally { ws.done(); }
});

// ---- Review round 2 additions ---------------------------------------------------------

test('a uniformly indented root reads the same in the hook and the validator, opt-in first or later', () => {
  for (const f of ['valid-indented-root-optin-first.md', 'valid-indented-root-optin-later.md']) {
    const text = fixture(f);
    assert.deepEqual(validateState(text).problems, [], f);
    const cfg = parseLocalConfig(text);
    assert.equal(isAutoAppendEnabled(cfg), true, f);
    assert.equal(cfg.guardrails, true, f);
    assert.equal(cfg.phase_router, 'off', f);
  }
});

test('folded phase and initiative are reported as unreadable by the hook, not claimed readable', () => {
  assert.ok(has(validateState(fixture('malformed-folded-phase.md')), /`phase` is "deliver" in the YAML but the hook reads null.*cannot read this form/));
  assert.ok(has(validateState(fixture('malformed-folded-initiative.md')), /`active_initiative` is .*cannot read this form/));
});

test('an artifact list supplied by a merge key is refused and the file is left byte-identical', () => {
  const base = '---\nschema: 1\ndefaults: &d\n  artifacts:\n    - id: a-20260801-0001\n      skill: s\n      title: "kept"\n      produced: 2026-08-01\n      provenance: decision\n<<: *d\n---\n\nbody\n';
  assert.deepEqual(validateState(base).problems, [], 'the merge-key file is itself valid');
  const ws = workspace(base);
  try {
    const snap = readSnapshot(ws.file);
    const r = appendArtifact(ws.file, entry('deliver-prd', 'a-20260808-abcd'), { baseDigest: snap.digest });
    assert.equal(r.status, 'invalid');
    assert.equal(readFileSync(ws.file, 'utf8'), base);
  } finally { ws.done(); }
});

test('a new entry with a path and no production hash is refused; the file is unchanged', () => {
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    const snap = readSnapshot(ws.file);
    const r = appendArtifact(ws.file, { ...entry('deliver-prd', 'a-20260808-abcd'), path: 'docs/x.md' }, { baseDigest: snap.digest });
    assert.equal(r.status, 'invalid');
    assert.match(r.problems[0], /production `hash`/);
    assert.equal(readFileSync(ws.file, 'utf8'), snap.text);
    const ok = appendArtifact(ws.file, { ...entry('deliver-prd', 'a-20260808-abcd'), path: 'docs/x.md', hash: 'sha256:' + 'd'.repeat(64) }, { baseDigest: snap.digest });
    assert.equal(ok.status, 'written');
  } finally { ws.done(); }
});

test('POSIX: a 0640 ledger keeps mode 0640 and its group when replaced', { skip: process.platform === 'win32' }, () => {
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    chmodSync(ws.file, 0o640);
    const other = (process.getgroups ? process.getgroups() : []).find((g) => g !== process.getgid());
    if (other !== undefined) { try { chownSync(ws.file, process.getuid(), other); } catch { /* group not assignable */ } }
    const before = statSync(ws.file);
    const snap = readSnapshot(ws.file);
    assert.equal(appendArtifact(ws.file, entry('deliver-prd', 'a-20260808-5678'), { baseDigest: snap.digest }).status, 'written');
    const after = statSync(ws.file);
    assert.equal(after.mode & 0o777, 0o640);
    assert.equal(after.uid, before.uid);
    assert.equal(after.gid, before.gid);
  } finally { ws.done(); }
});

test('the documented ignore rule covers both the ledger and an abandoned temp sibling', (t) => {
  const doc = readFileSync(path.join(path.dirname(FIX), '..', '..', 'site', 'src', 'content', 'docs', 'concepts', 'hooks.md'), 'utf8');
  const rule = /Add `(\.claude\/pm-skills\.local\.md[^`]*)` to your project's `\.gitignore`/.exec(doc);
  assert.ok(rule, 'hooks.md must state the ignore rule');
  const ws = workspace(fixture('valid-minimal.md'));
  try {
    try { execFileSync('git', ['init', '-q'], { cwd: ws.root }); } catch { t.skip('git not available'); return; }
    writeFileSync(path.join(ws.root, '.gitignore'), rule[1] + '\n', 'utf8');
    const snap = readSnapshot(ws.file);
    const tmpName = 'pm-skills.local.md.tmp-' + process.pid + '-deadbeef'; // the pattern appendArtifact uses
    writeFileSync(path.join(ws.root, '.claude', tmpName), snap.text, 'utf8');
    for (const name of ['pm-skills.local.md', tmpName]) {
      execFileSync('git', ['check-ignore', '-q', '.claude/' + name], { cwd: ws.root }); // exit 1 would throw
    }
  } finally { ws.done(); }
});
