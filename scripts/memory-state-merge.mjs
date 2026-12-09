// memory-state-merge.mjs - REFERENCE merge procedure for appending one artifact entry to
// `.claude/pm-skills.local.md`. Issue #268, item 2.
//
// WHAT THIS IS. Nothing in this repo writes the state file: the hooks only read it, and
// every writing skill is prose an agent follows. So there is no shipped writer to test.
// This module is the executable statement of what the contracts' **Write discipline**
// bullet asks for, so the discipline can be tested and so a skill or agent has one
// concrete procedure to follow:
//
//   1. snapshot  = readSnapshot(file)          at the time the proposal is drafted
//   2. ...the proposal is shown; an arbitrary human pause follows...
//   3. appendArtifact(file, entry, { baseDigest: snapshot.digest })
//        - re-reads the file now
//        - if its digest differs from baseDigest, writes NOTHING and returns
//          { status: 'changed', current } so the caller re-proposes against current state
//        - otherwise inserts ONLY the new entry as text, leaving every other byte alone
//        - refuses to write a result the shape validator would reject
//
// WHAT IT GUARANTEES, exactly. A proposal is rejected when another write COMPLETED
// before this call's re-read. That covers the long human pause between proposal and
// confirmation, which is the realistic case.
//
// WHAT IT DOES NOT GUARANTEE. It takes no lock and does not serialize the re-read
// through the replacement. Two writers that both finish the digest comparison before
// either renames will both report `written`, and the second rename drops the first
// entry. No bound on that window is claimed. An agent is also free to ignore this
// procedure and use its own edit primitive. See concepts/hooks.md.

import { readFileSync, writeFileSync, renameSync, existsSync, statSync, chmodSync, unlinkSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import yaml from 'js-yaml';
import { validateState, frontmatterText, CONFORMING_ID } from './check-memory-state.mjs';

// Matches `artifacts:`, `artifacts: []`, and either with a trailing `# comment`.
const ARTIFACTS_KEY = /^artifacts:([ \t]*\[\s*\])?([ \t]*#.*)?[ \t]*$/m;

export function digestOf(text) {
  return 'sha256:' + createHash('sha256').update(text).digest('hex');
}

/** Read the file as it is now. `null` when the file does not exist (memory is opt-in). */
export function readSnapshot(file) {
  if (!existsSync(file)) return null;
  const text = readFileSync(file, 'utf8');
  return { text, digest: digestOf(text) };
}

/** `a-YYYYMMDD-xxxx`: date prefix plus random suffix, per the ledger delta spec. */
export function newArtifactId(date = new Date()) {
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
  return 'a-' + ymd + '-' + randomBytes(3).toString('hex');
}

/** Render one entry as YAML list-item lines (no trailing newline), via js-yaml so nested
 *  mappings, typed arrays, booleans and numbers round-trip to what the caller supplied. */
export function renderEntry(entry, indent = 2) {
  const pad = ' '.repeat(indent);
  const dumped = yaml.dump([entry], { lineWidth: -1, noRefs: true }).replace(/\n$/, '');
  return dumped.split('\n').map((l) => pad + l);
}

/** Insert an entry into the file text, newest first. Pure text surgery: every byte outside
 *  the inserted lines is preserved, which is what keeps unknown fields and comments intact. */
export function insertEntry(text, entry) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const fm = frontmatterText(text);
  if (fm === null) throw new Error('no frontmatter to insert into');
  const fmStart = text.indexOf(fm);
  const m = ARTIFACTS_KEY.exec(fm);
  if (!m) {
    const block = 'artifacts:' + eol + renderEntry(entry).join(eol);
    const at = fmStart + fm.length;
    return text.slice(0, at) + eol + block + text.slice(at);
  }
  const keyEnd = fmStart + m.index + m[0].length;
  const rest = text.slice(keyEnd);
  const firstItem = /^\r?\n([ \t]*)- /.exec(rest);
  const indent = firstItem ? firstItem[1].length : 2;
  const lines = renderEntry(entry, indent).join(eol);
  if (m[1]) { // `artifacts: []` becomes a block list; a trailing comment is kept
    const keyStart = fmStart + m.index;
    return text.slice(0, keyStart) + 'artifacts:' + (m[2] || '') + eol + lines + text.slice(keyEnd);
  }
  return text.slice(0, keyEnd) + eol + lines + rest;
}

/**
 * Append one entry using the re-read / detect / merge procedure.
 * Returns { status: 'written', digest, warnings } | { status: 'changed', current } |
 *         { status: 'no-state-file' } | { status: 'invalid', problems }.
 * A NEW write must carry a conforming `id`; legacy entries already in the file are left alone.
 */
export function appendArtifact(file, entry, { baseDigest }) {
  const current = readSnapshot(file);
  if (current === null) return { status: 'no-state-file' };
  if (current.digest !== baseDigest) return { status: 'changed', current };
  if (typeof entry.id !== 'string' || !CONFORMING_ID.test(entry.id)) {
    return { status: 'invalid', problems: ['a new entry needs a conforming `id` (see newArtifactId)'] };
  }
  const next = insertEntry(current.text, entry);
  const check = validateState(next);
  if (check.problems.length) return { status: 'invalid', problems: check.problems };

  // Owner-only temp file, created exclusively, carrying the original file's mode so the
  // rename cannot widen who can read a private ledger. Mode bits are a no-op on Windows.
  const mode = statSync(file).mode & 0o777;
  const tmp = file + '.tmp-' + process.pid + '-' + randomBytes(4).toString('hex');
  try {
    writeFileSync(tmp, next, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    chmodSync(tmp, mode); // the create mode is masked by umask; set the exact original mode
    renameSync(tmp, file); // atomic replace on one volume: a reader never sees half a file
  } catch (err) {
    try { unlinkSync(tmp); } catch { /* temp never created or already gone */ }
    throw err;
  }
  return { status: 'written', digest: digestOf(next), warnings: check.warnings };
}
