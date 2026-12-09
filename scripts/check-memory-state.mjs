#!/usr/bin/env node
// check-memory-state.mjs - shape validator for a WRITTEN project-memory state file
// (`.claude/pm-skills.local.md`). Issue #268, item 1.
//
// WHY THIS IS A SEPARATE SCRIPT, NOT AN EXTENSION OF check-memory-contracts.mjs.
// The two validators read different inputs and fail for different owners.
// check-memory-contracts.mjs reads SKILL.md prose in this repo, so a failure means a
// skill author must fix a skill. This script reads a state file that lives in a USER'S
// project, so a failure means a skill wrote a bad file, or a human hand-edited one.
// Bolting a YAML parser and a file-shape model onto the prose checker would also couple
// two unrelated change rates. They share only the provenance-tag list, which is imported.
//
// WHAT IT CHECKS. The documented schema (site concepts/hooks.md plus the ledger fields in
// the v2.32.0 ledger delta spec): `schema`, `phase`, `active_initiative`,
// `memory_auto_append`, `artifacts[]`, and `runs[]`.
//
// WHAT IT DELIBERATELY DOES NOT CHECK. Unknown keys, at the top level or inside an
// artifact entry, are ALLOWED and reported as a count only. An older skill must be able
// to write a file that a newer skill extended without stripping the newer skill's data,
// and a validator that rejected unknown fields would push skills toward stripping them.
// It also cannot tell whether the file is a faithful record of what happened.
//
// It also cross-checks the shipped hook reader (hooks/lib/frontmatter.mjs), a flat-scalar
// matcher that is not a YAML parser. Where it reads `phase`, `active_initiative` or
// `memory_auto_append` differently from the YAML (an indented copy of the key matched
// first, a folded scalar returned as its marker, the nested `memory: {auto_append: true}`
// form), the file is reported as an error. The reader's weakness is detected, not fixed.
//
// Usage:  node scripts/check-memory-state.mjs [file ...]
//         With no file, checks `.claude/pm-skills.local.md` in the cwd when it exists.
// Exit:   0 = valid (or no state file to check)   1 = problems found   2 = usage error

import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { PROVENANCE_TAGS } from './check-memory-contracts.mjs';
import { splitFrontmatter, getField } from '../hooks/lib/frontmatter.mjs';
import { memoryPhase, activeInitiative, isAutoAppendEnabled } from '../hooks/lib/local-config.mjs';

// What the shipped hook reads from these three keys. This mirrors readLocalConfig in
// hooks/lib/local-config.mjs as it stands (its reader is a flat-scalar matcher that also
// matches indented keys and returns a folded-scalar marker as the value), and a test pins
// the mirror to readLocalConfig. The reader's known weaknesses are DETECTED here, not fixed.
export function hookView(text) {
  const fm = splitFrontmatter(text);
  const cfg = {};
  const phase = getField(fm, 'phase');
  if (phase !== null) cfg.phase = phase;
  const init = getField(fm, 'active_initiative');
  if (init !== null) cfg.active_initiative = init;
  const auto = getField(fm, 'memory_auto_append');
  if (auto !== null) cfg.memory_auto_append = auto === 'true';
  return cfg;
}

// A conforming new id: date prefix plus random suffix, a ULID, or a UUID.
export const CONFORMING_ID = /^(a-\d{8}-[0-9a-z]{4,}|[0-9A-HJKMNP-TV-Z]{26}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

export const PHASES = ['discover', 'define', 'develop', 'deliver', 'measure', 'iterate'];
export const RUN_RESULTS = ['PRODUCED', 'EMPTY', 'FAILED', 'SKIPPED-MANUAL'];
export const STEP_STATUSES = ['OK', 'STOP', 'WAITING-FOR-CONFIRMATION'];
const REQUIRED_ENTRY = ['skill', 'title', 'provenance', 'produced'];
const KNOWN_TOP = ['schema', 'updated', 'phase', 'active_initiative', 'memory_auto_append',
  'guardrails', 'guardrail_checks', 'phase_router', 'artifacts', 'runs'];
const KNOWN_ENTRY = [...REQUIRED_ENTRY, 'id', 'path', 'summary', 'hash', 'hash_at_confirm', 'derived_from'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HASH = /^sha256:[0-9a-f]{64}$/;

/** Split the leading frontmatter fence. Returns the YAML text or null. The closing fence
 *  must be a whole `---` line, so a `----` Markdown rule does not close the block. */
export function frontmatterText(fileText) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(fileText);
  return m ? m[1] : null;
}

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
const isDate = (v) => v instanceof Date || (typeof v === 'string' && ISO_DATE.test(v));

/**
 * Validate state-file text. Returns { problems: string[], unknownTop: string[],
 * unknownEntryFields: string[] }. Pure; never throws.
 */
export function validateState(fileText, { parseConfig = hookView } = {}) {
  const problems = [];
  // `warnings` are legacy-entry notices: the entry predates the ledger fields (stable id,
  // production hash), stays readable, and is not an error. New writes should not add them.
  const warnings = [];
  const out = { problems, warnings, unknownTop: [], unknownEntryFields: [] };

  const fmText = frontmatterText(fileText);
  if (fmText === null) {
    problems.push('no frontmatter: the file must open with a `---` fenced block');
    return out;
  }
  let data;
  try {
    data = yaml.load(fmText);
  } catch (e) {
    problems.push('frontmatter is not valid YAML: ' + String(e.message).split('\n')[0]);
    return out;
  }
  if (data === undefined || data === null) data = {};
  if (!isMap(data)) {
    problems.push('frontmatter must be a mapping of keys to values');
    return out;
  }

  out.unknownTop = Object.keys(data).filter((k) => !KNOWN_TOP.includes(k));

  if ('schema' in data && data.schema !== 1) {
    problems.push('`schema` must be the integer 1, found ' + JSON.stringify(data.schema));
  }
  if ('phase' in data && data.phase !== null &&
      !(typeof data.phase === 'string' && PHASES.includes(data.phase.trim().toLowerCase()))) {
    problems.push('`phase` must be one of ' + PHASES.join(', ') + ', found ' + JSON.stringify(data.phase));
  }
  if ('active_initiative' in data && data.active_initiative !== null && typeof data.active_initiative !== 'string') {
    problems.push('`active_initiative` must be a string or null');
  }
  if ('memory_auto_append' in data && typeof data.memory_auto_append !== 'boolean') {
    problems.push('`memory_auto_append` must be the boolean true or false, found ' + JSON.stringify(data.memory_auto_append));
  }
  if (isMap(data.memory) && 'auto_append' in data.memory) {
    problems.push('nested `memory.auto_append` is not read by the hook; use the flat `memory_auto_append` key');
  }

  // Hook-reader parity. A mirror of the shipped hook's reader (hookView) reads the file,
  // and its EFFECTIVE phase, initiative and opt-in are compared with the YAML values run
  // through the same normalizers. Unset on both sides agrees. A difference means the hook
  // would act on something other than what the file says, for example a folded scalar
  // (`phase: >-`) whose marker the flat reader returns as the value.
  const hookCfg = parseConfig(fileText);
  const yamlPhase = memoryPhase({ phase: data.phase });
  const hookPhase = memoryPhase(hookCfg);
  if (yamlPhase !== hookPhase) {
    problems.push('`phase` is ' + JSON.stringify(yamlPhase) + ' in the YAML but the hook reads ' + JSON.stringify(hookPhase) +
      '; the hook reads it differently');
  }
  const yamlInit = activeInitiative({ active_initiative: data.active_initiative });
  const hookInit = activeInitiative(hookCfg);
  if (yamlInit !== hookInit) {
    problems.push('`active_initiative` is ' + JSON.stringify(yamlInit) + ' in the YAML but the hook reads ' + JSON.stringify(hookInit) +
      '; the hook reads it differently');
  }
  // The opt-in switch: absent reads as off on both sides. A disagreement means the hook
  // would write when the file says it should not, or the reverse.
  const yamlAuto = data.memory_auto_append === true;
  const hookAuto = isAutoAppendEnabled(hookCfg);
  if (yamlAuto !== hookAuto) {
    problems.push('`memory_auto_append` is ' + yamlAuto + ' in the YAML but the hook reads ' + hookAuto +
      '; the hook reads it differently (an indented or nested copy of the key is being matched)');
  }

  const ids = new Map();
  const entries = [];
  if ('artifacts' in data && data.artifacts !== null) {
    if (!Array.isArray(data.artifacts)) {
      problems.push('`artifacts` must be a list');
    } else {
      data.artifacts.forEach((e, i) => {
        const where = 'artifacts[' + i + ']';
        if (!isMap(e)) { problems.push(where + ' must be a mapping'); return; }
        entries.push({ e, i });
        for (const k of Object.keys(e)) if (!KNOWN_ENTRY.includes(k) && !out.unknownEntryFields.includes(k)) out.unknownEntryFields.push(k);
        for (const k of REQUIRED_ENTRY) if (e[k] === undefined || e[k] === null || e[k] === '') problems.push(where + ' is missing required field `' + k + '`');
        for (const k of ['skill', 'title']) if (e[k] != null && typeof e[k] !== 'string') problems.push(where + '.' + k + ' must be a string');
        if (e.provenance != null && !PROVENANCE_TAGS.includes(e.provenance)) {
          problems.push(where + '.provenance must be one of ' + PROVENANCE_TAGS.join(', ') + ', found ' + JSON.stringify(e.provenance));
        }
        if (e.produced != null && !isDate(e.produced)) problems.push(where + '.produced must be an ISO date (YYYY-MM-DD)');
        if (e.path != null) {
          if (typeof e.path !== 'string' || /^([a-zA-Z]:|\/|\\)/.test(e.path) || e.path.split(/[\\/]/).includes('..')) {
            problems.push(where + '.path must be a repo-relative path');
          }
        }
        if (e.summary != null && typeof e.summary !== 'string') problems.push(where + '.summary must be a string');
        if (e.id !== undefined) {
          if (typeof e.id !== 'string' || !e.id || /\s/.test(e.id)) problems.push(where + '.id must be a non-empty string without spaces');
          else if (/^a-\d+$/.test(e.id)) problems.push(where + '.id `' + e.id + '` is a bare counter; use a date prefix plus a random suffix');
          else if (ids.has(e.id)) problems.push(where + '.id `' + e.id + '` duplicates artifacts[' + ids.get(e.id) + ']');
          else {
            ids.set(e.id, i);
            if (!CONFORMING_ID.test(e.id)) warnings.push(where + ': legacy entry, id `' + e.id + '` is not a date-prefixed, ULID, or UUID id');
          }
        } else {
          warnings.push(where + ': legacy entry, no `id`, so no other entry can point at it');
        }
        if (e.path != null && e.hash === undefined) {
          warnings.push(where + ': legacy entry, `path` is set but there is no production `hash`, so later edits cannot be detected');
        }
        if (e.hash !== undefined) {
          if (typeof e.hash !== 'string' || !HASH.test(e.hash)) problems.push(where + '.hash must look like sha256:<64 hex characters>');
          if (e.path == null) problems.push(where + '.hash is present but `path` is not; an entry with no file has nothing to hash');
        }
        if (e.hash_at_confirm !== undefined) {
          if (typeof e.hash_at_confirm !== 'string' || !HASH.test(e.hash_at_confirm)) problems.push(where + '.hash_at_confirm must look like sha256:<64 hex characters>');
          if (e.hash === undefined) problems.push(where + '.hash_at_confirm is present without `hash`');
          else if (e.hash_at_confirm === e.hash) problems.push(where + '.hash_at_confirm equals `hash`; omit it when they match');
        }
        if (e.derived_from !== undefined && (!Array.isArray(e.derived_from) || e.derived_from.some((x) => typeof x !== 'string'))) {
          problems.push(where + '.derived_from must be a list of artifact ids');
        }
      });
      // Provenance edges: resolve, no self-edges, no cycles.
      const graph = new Map();
      for (const { e, i } of entries) {
        if (!Array.isArray(e.derived_from)) continue;
        for (const t of e.derived_from) {
          if (typeof t !== 'string') continue;
          if (!ids.has(t)) problems.push('artifacts[' + i + '].derived_from names `' + t + '`, which is not an artifact id in this file (dangling edge)');
          else if (ids.get(t) === i) problems.push('artifacts[' + i + '].derived_from names itself');
          // The list is newest first, so a source must sit LATER in the list than its consumer.
          else if (ids.get(t) < i) problems.push('artifacts[' + i + '].derived_from names `' + t + '`, a newer entry (forward edge)');
        }
        if (typeof e.id === 'string') graph.set(e.id, e.derived_from.filter((t) => typeof t === 'string' && ids.has(t)));
      }
      const state = new Map();
      const visit = (n, trail) => {
        if (state.get(n) === 2) return;
        if (state.get(n) === 1) { problems.push('derived_from cycle: ' + [...trail, n].join(' -> ')); return; }
        state.set(n, 1);
        for (const t of graph.get(n) || []) visit(t, [...trail, n]);
        state.set(n, 2);
      };
      for (const n of graph.keys()) visit(n, []);
    }
  }

  if ('runs' in data && data.runs !== null) {
    if (!Array.isArray(data.runs)) {
      problems.push('`runs` must be a list');
    } else {
      data.runs.forEach((r, i) => {
        const where = 'runs[' + i + ']';
        if (!isMap(r)) { problems.push(where + ' must be a mapping'); return; }
        if (typeof r.id !== 'string' || !r.id) problems.push(where + ' is missing a string `id`');
        if (r.steps === undefined) return;
        if (!Array.isArray(r.steps)) { problems.push(where + '.steps must be a list'); return; }
        r.steps.forEach((s, j) => {
          const sw = where + '.steps[' + j + ']';
          if (!isMap(s)) { problems.push(sw + ' must be a mapping'); return; }
          if (!RUN_RESULTS.includes(s.result)) problems.push(sw + '.result must be one of ' + RUN_RESULTS.join(', '));
          if (!STEP_STATUSES.includes(s.step_status)) problems.push(sw + '.step_status must be one of ' + STEP_STATUSES.join(', '));
          if (s.artifact != null && !ids.has(s.artifact)) problems.push(sw + '.artifact `' + s.artifact + '` is not an artifact id in this file');
        });
      });
    }
  }

  return out;
}

function main() {
  const args = process.argv.slice(2);
  if (args.some((a) => a.startsWith('--'))) {
    console.error('usage: node scripts/check-memory-state.mjs [file ...]');
    process.exit(2);
  }
  const files = args.length ? args : [path.join('.claude', 'pm-skills.local.md')];
  let failed = 0;
  console.log('=== Project Memory State File Check ===');
  for (const f of files) {
    if (!existsSync(f)) {
      console.log(f + ': not present, nothing to check (the file is opt-in)');
      continue;
    }
    const r = validateState(readFileSync(f, 'utf8'));
    if (r.problems.length) {
      failed++;
      console.log('FAIL ' + f);
      for (const p of r.problems) console.log('  - ' + p);
    } else {
      const extra = r.unknownTop.length + r.unknownEntryFields.length;
      console.log('PASS ' + f + (extra ? ' (' + extra + ' unknown field(s) preserved, not judged)' : ''));
    }
    for (const w of r.warnings) console.log('  warning: ' + w);
  }
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
