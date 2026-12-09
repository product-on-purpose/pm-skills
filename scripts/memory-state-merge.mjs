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
// WHAT IT DOES NOT DO. It takes no lock. Between the digest comparison and the rename
// another process can still write, so this narrows the lost-update window from "the whole
// human pause" to "microseconds"; it does not close it. An agent is also free to ignore
// this procedure and use its own edit primitive. See concepts/hooks.md.

import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { validateState, frontmatterText } from './check-memory-state.mjs';

const ARTIFACTS_KEY = /^artifacts:[ \t]*(\[\s*\])?[ \t]*$/m;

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

const q = (s) => JSON.stringify(String(s)); // a JSON string is a valid YAML double-quoted scalar
const scalar = (v) => (typeof v === 'string' && !/^\d{4}-\d{2}-\d{2}$/.test(v) ? q(v) : String(v));

/** Render one entry as YAML list-item lines (no trailing newline). */
export function renderEntry(entry, indent = 2) {
  const pad = ' '.repeat(indent);
  const lines = [];
  Object.entries(entry).forEach(([k, v], idx) => {
    const lead = idx === 0 ? pad + '- ' : pad + '  ';
    if (Array.isArray(v)) lines.push(lead + k + ': [' + v.map((x) => q(x)).join(', ') + ']');
    else lines.push(lead + k + ': ' + scalar(v));
  });
  return lines;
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
  if (m[1]) { // `artifacts: []` becomes a block list
    const keyStart = fmStart + m.index;
    return text.slice(0, keyStart) + 'artifacts:' + eol + lines + text.slice(keyEnd);
  }
  return text.slice(0, keyEnd) + eol + lines + rest;
}

/**
 * Append one entry using the re-read / detect / merge procedure.
 * Returns { status: 'written', digest } | { status: 'changed', current } |
 *         { status: 'no-state-file' } | { status: 'invalid', problems }.
 */
export function appendArtifact(file, entry, { baseDigest }) {
  const current = readSnapshot(file);
  if (current === null) return { status: 'no-state-file' };
  if (current.digest !== baseDigest) return { status: 'changed', current };
  const next = insertEntry(current.text, entry);
  const check = validateState(next);
  if (check.problems.length) return { status: 'invalid', problems: check.problems };
  const tmp = file + '.tmp-' + process.pid;
  writeFileSync(tmp, next, 'utf8');
  renameSync(tmp, file); // atomic replace on one volume: a reader never sees half a file
  return { status: 'written', digest: digestOf(next) };
}
