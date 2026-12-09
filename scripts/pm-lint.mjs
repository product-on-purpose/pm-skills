#!/usr/bin/env node
// pm-lint.mjs - validate a saved PM artifact against its skill's output schema (M-40, issue #258).
//
// Usage:
//   node scripts/pm-lint.mjs --skill=<name> --artifact=<path>      lint one saved artifact
//   node scripts/pm-lint.mjs --skill=<name> --artifact=<path> --sample
//                                                                  the file is a library sample: lint
//                                                                  only its "## Output" section
//   node scripts/pm-lint.mjs --skill=<name> --samples              lint every library sample of the skill; exit 1 only if none conform
//   node scripts/pm-lint.mjs --skill=<name> --artifact=<path> --dump
//                                                                  print the object the schema validates
//   Add --root=<dir> to lint against a different repository root (used by the tests).
//   --dump keeps the object on stdout and prints the findings on stderr; the exit status is unchanged.
//
// Install first: this script needs ajv and js-yaml. Run `npm ci` at the root of the clone, marketplace
// copy or unzipped release before the first run. Without it, Node fails with a module-not-found error.
//
// Exit: 0 = conforms, 1 = findings, 2 = usage or setup error (no schema declared, unreadable file).
//
// HOW A MARKDOWN ARTIFACT BECOMES AN OBJECT. A JSON Schema validates JSON, and a PM artifact is
// Markdown. mapArtifact() converts one to the other with four rules, all derived from the heading
// structure the skill's TEMPLATE.md already uses:
//   1. YAML frontmatter, when present, becomes `frontmatter`. It is optional: library samples and
//      most saved artifacts carry none.
//   2. The first `# ` heading becomes `title`.
//   3. Each `## ` heading becomes `sections["<heading text>"]`, with:
//        line         1-based line of the heading in the file (used for diagnostics)
//        text         the body under the heading, subsection bodies included, with heading lines and
//                     HTML comments removed (so an outline of bare headings is empty)
//        items        the column-0 bullet or numbered list items under the heading
//        subsections  each `### ` heading mapped to { line, text }
//   4. Headings inside fenced code blocks and HTML comments are ignored. `####` and deeper stay
//      inside the text of their parent.
// Schema keys are the template's own heading text, so the schema documents the template (REQ-2).
// The full convention is in docs/internal/output-schema-convention.md.
//
// No model calls. Pure Node plus ajv and js-yaml (root devDependencies).

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import yaml from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020.js';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const normalizeEol = (s) => s.replace(/\r\n/g, '\n');
// CommonMark fences: up to 3 spaces of indent, then 3 or more backticks or tildes. A closing fence
// uses the same character, at least as many of them, and nothing else on the line.
const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})(.*)$/;
export function fenceOpen(line) {
  const m = FENCE_OPEN.exec(line);
  if (!m || (m[1][0] === '`' && m[2].includes('`'))) return null;
  return { ch: m[1][0], len: m[1].length, info: m[2].trim() };
}
export function fenceCloses(line, open) {
  const m = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line);
  return Boolean(m) && m[1][0] === open.ch && m[1].length >= open.len;
}
const THEMATIC_BREAK = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const ITEM =/^(?:[-*+]|\d+[.)])\s+(\S.*)$/;

/** One Ajv instance shape shared by pm-lint and check-schema-validity.mjs. */
export function createAjv() {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  // REQ-8: the schema carries its own version, independent of the skill's metadata.version.
  ajv.addKeyword({ keyword: 'schema_version', schemaType: 'string' });
  return ajv;
}

/** Split optional YAML frontmatter off the top. Returns the body and the 0-based line offset of the body. */
export function splitFrontmatter(text) {
  const lines = normalizeEol(text).split('\n');
  if (lines[0] !== '---') return { frontmatter: null, frontmatterError: null, lines, offset: 0 };
  const end = lines.indexOf('---', 1);
  if (end === -1) return { frontmatter: null, frontmatterError: 'frontmatter opens with --- but never closes', lines, offset: 0 };
  let frontmatter = null;
  let frontmatterError = null;
  try {
    const parsed = yaml.load(lines.slice(1, end).join('\n'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) frontmatter = parsed;
    else frontmatterError = 'frontmatter is not a mapping';
  } catch (e) {
    frontmatterError = `frontmatter does not parse as YAML (${e.reason || e.message})`;
  }
  return { frontmatter, frontmatterError, lines, offset: end + 1 };
}

// Index of the first `<!--` that is not inside a matched inline code span, or -1. A backtick run is a
// span only when a run of the same length closes it later on the line; an unmatched run is literal.
function findCommentOpen(s) {
  let i = 0;
  while (i < s.length) {
    if (s[i] === '`') {
      let j = i;
      while (s[j] === '`') j += 1;
      const n = j - i;
      let k = j;
      let closed = -1;
      while (k < s.length) {
        if (s[k] === '`') {
          let m = k;
          while (s[m] === '`') m += 1;
          if (m - k === n) { closed = m; break; }
          k = m;
        } else k += 1;
      }
      i = closed === -1 ? j : closed;
    } else if (s.startsWith('<!--', i)) {
      return i;
    } else i += 1;
  }
  return -1;
}

/**
 * One line-aware scanner for fences and HTML comments together. Returns the lines with comment text
 * blanked (line count and fenced content unchanged) and the 0-based line where an unterminated
 * comment opened, or null. A comment marker inside a fenced block is literal text, and a fence
 * marker inside a comment is hidden text.
 */
export function scanLines(lines) {
  const visible = [];
  let fence = null;
  let commentOpenedAt = null;
  lines.forEach((raw, i) => {
    if (fence) {
      visible.push(raw);
      if (fenceCloses(raw, fence)) fence = null;
      return;
    }
    if (commentOpenedAt === null) {
      const o = fenceOpen(raw);
      if (o) { fence = o; visible.push(raw); return; }
    }
    let out = '';
    let rest = raw;
    for (;;) {
      if (commentOpenedAt !== null) {
        const close = rest.indexOf('-->');
        if (close === -1) { rest = ''; break; }
        rest = rest.slice(close + 3);
        commentOpenedAt = null;
      }
      const open = findCommentOpen(rest);
      if (open === -1) { out += rest; break; }
      out += rest.slice(0, open);
      rest = rest.slice(open + 4);
      commentOpenedAt = i;
    }
    visible.push(out);
  });
  return { visible, unterminated: commentOpenedAt };
}

// Frontmatter is attached to the object that gets validated and dumped, so it must be a finite tree.
// Check by object identity (a cycle) and bound the EXPANDED size, because shared YAML aliases can
// make a small document describe a huge tree. Nothing is serialized before this passes.
export const FRONTMATTER_NODE_CAP = 10000;
export const FRONTMATTER_CHAR_CAP = 1000000; // expanded serialized size, repeats included
export function frontmatterProblem(value, cap = FRONTMATTER_NODE_CAP, charCap = FRONTMATTER_CHAR_CAP) {
  const stack = [{ v: value, exit: false }];
  const path = new Set();
  let count = 0;
  let chars = 0;
  while (stack.length) {
    const { v, exit } = stack.pop();
    if (exit) { path.delete(v); continue; }
    count += 1;
    if (count > cap) return `frontmatter expands to more than ${cap} values (shared YAML aliases), which is too large to check`;
    if (v === null || typeof v !== 'object') {
      chars += (typeof v === 'string' ? v.length : String(v).length) + 2;
      if (chars > charCap) return `frontmatter expands to more than ${charCap} characters (shared YAML aliases), which is too large to check`;
      continue;
    }
    if (path.has(v)) return 'frontmatter contains a recursive YAML alias and cannot be represented as JSON';
    path.add(v);
    stack.push({ v, exit: true });
    if (Array.isArray(v)) {
      for (const child of v) stack.push({ v: child, exit: false });
    } else {
      for (const [key, child] of Object.entries(v)) {
        chars += key.length + 4; // the quoted key and its colon
        stack.push({ v: child, exit: false });
      }
      if (chars > charCap) return `frontmatter expands to more than ${charCap} characters (shared YAML aliases), which is too large to check`;
    }
  }
  return null;
}

/**
 * Library samples wrap the artifact in a Scenario / Prompt / Output page. Return only the text
 * under the first "## Output" heading, unwrapping a ```markdown fence when the sample uses one.
 * `offset` is the 0-based file line of the first returned line, so diagnostics keep file line numbers.
 */
export function extractSampleOutput(text) {
  const lines = normalizeEol(text).split('\n');
  // Find the wrapper's Output heading outside fenced blocks and HTML comments, so a Prompt that
  // quotes "## Output" inside a fence cannot start the extraction early.
  const { visible } = scanLines(lines);
  let at = -1;
  let fence = null;
  for (let i = 0; i < visible.length; i += 1) {
    if (fence) { if (fenceCloses(visible[i], fence)) fence = null; continue; }
    const o = fenceOpen(visible[i]);
    if (o) { fence = o; continue; }
    if (/^##\s+Output\s*$/.test(visible[i])) { at = i; break; }
  }
  if (at === -1) return null;
  // Carry the scanner state across the boundary: a comment still open after the heading line hides
  // the whole artifact from a Markdown reader, so the extraction carries a finding instead of a pass.
  const prefix = scanLines(lines.slice(0, at + 1));
  const problem = prefix.unterminated === null ? null
    : { line: prefix.unterminated + 1, message: 'unterminated HTML comment on or before the Output heading: the artifact below it is hidden from a Markdown reader' };
  const withProblem = (r) => (problem ? { ...r, problem } : r);
  let start = at + 1;
  while (start < lines.length && lines[start].trim() === '') start += 1;
  const open = start < lines.length ? fenceOpen(lines[start]) : null;
  if (open && open.ch === '`' && /^(markdown|md)?$/.test(open.info)) {
    // A longer outer fence ignores shorter inner fences. With a 3-backtick outer fence, an inner
    // fence that has an info string (```js) opens a nested block, and its bare closer is not ours.
    let depth = 0;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i += 1) {
      const inner = fenceOpen(lines[i]);
      if (open.len === 3 && inner && inner.ch === '`' && inner.len === 3 && inner.info) depth += 1;
      else if (fenceCloses(lines[i], open)) {
        if (depth === 0) { end = i; break; }
        depth -= 1;
      }
    }
    return withProblem({ text: lines.slice(start + 1, end).join('\n'), offset: start + 1 });
  }
  return withProblem({ text: lines.slice(at + 1).join('\n'), offset: at + 1 });
}

/** Map a Markdown artifact to the object its schema validates. `lineOffset` shifts line numbers to file lines. */
export function mapArtifact(text, lineOffset = 0) {
  const { frontmatter, frontmatterError, lines, offset } = splitFrontmatter(text);
  const base = lineOffset + offset;
  // HTML comments become blank text (line numbers stay stable); comment markers inside fences stay literal.
  const scanned = scanLines(lines.slice(offset));
  const body = scanned.visible.join('\n');
  const out = { title: '', sections: {} };
  const problems = frontmatterError ? [{ line: lineOffset + 1, message: frontmatterError }] : [];
  if (scanned.unterminated !== null) {
    // A reader hides everything after an unclosed comment, so the artifact cannot be trusted to show its sections.
    problems.push({ line: base + scanned.unterminated + 1, message: 'unterminated HTML comment: everything after this line is hidden from a Markdown reader' });
  }
  if (frontmatter) {
    const bad = frontmatterProblem(frontmatter);
    if (bad) problems.push({ line: lineOffset + 1, message: bad });
    else out.frontmatter = frontmatter;
  }

  let fence = null;
  let section = null;
  let sub = null;
  body.split('\n').forEach((raw, i) => {
    const lineNo = base + i + 1;
    let fenceLine = false; // true on a fence delimiter line (opening or closing), never on fenced content
    if (fence) {
      if (fenceCloses(raw, fence)) { fence = null; fenceLine = true; }
    } else {
      const o = fenceOpen(raw);
      if (o) { fence = o; fenceLine = true; }
    }
    const heading = fence || fenceLine ? null : /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(raw);
    if (heading) {
      const [, hashes, name] = heading;
      if (hashes.length === 1) {
        if (!out.title) { out.title = name; out.titleLine = lineNo; }
        section = null; sub = null;
        return;
      }
      if (hashes.length === 2) {
        sub = null;
        // A repeated H2 keeps the first occurrence; the later one is reported by pm-lint, not mapped.
        section = out.sections[name] ? null : (out.sections[name] = { line: lineNo, text: '', items: [], subsections: {} });
        if (!section) problems.push({ line: lineNo, message: `duplicate section "${name}" (the first one at line ${out.sections[name].line} is the one validated)` });
        return;
      }
      if (section) {
        sub = section.subsections[name] ? null : (section.subsections[name] = { line: lineNo, text: '' });
        return; // the heading line is a label, not content: it never counts toward `text`
      }
    }
    if (!section) return;
    // Fence delimiters and thematic breaks (---, ***, ___) are not content. Fenced content is.
    if (fenceLine || (!fence && THEMATIC_BREAK.test(raw))) return;
    section.text += `${raw}\n`;
    if (sub) sub.text += `${raw}\n`;
    if (!fence) {
      const item = ITEM.exec(raw);
      if (item) section.items.push(item[1].trim());
    }
  });
  for (const s of Object.values(out.sections)) {
    s.text = s.text.trim();
    for (const ss of Object.values(s.subsections)) ss.text = ss.text.trim();
  }
  Object.defineProperty(out, 'problems', { value: problems, enumerable: false });
  return out;
}

/** Resolve the skill's declared output schema. Throws an Error with a plain message on setup problems. */
export function loadSkillSchema(root, skill) {
  const skillFile = path.join(root, 'skills', skill, 'SKILL.md');
  if (!existsSync(skillFile)) throw new Error(`no skill named "${skill}" (looked for ${path.relative(root, skillFile)})`);
  const { frontmatter } = splitFrontmatter(readFileSync(skillFile, 'utf8'));
  const declared = frontmatter?.metadata?.output_schema;
  if (!declared) throw new Error(`skill "${skill}" declares no output schema (no metadata.output_schema in its SKILL.md)`);
  const schemaFile = path.join(root, 'skills', skill, 'references', declared);
  if (!existsSync(schemaFile)) throw new Error(`skill "${skill}" declares output_schema "${declared}" but skills/${skill}/references/${declared} does not exist`);
  return { schema: JSON.parse(readFileSync(schemaFile, 'utf8')), schemaFile };
}

function lineFor(object, instancePath, fallback) {
  // Walk the JSON pointer and keep the deepest `line` seen on the way down.
  let node = object;
  let line = fallback;
  for (const raw of instancePath.split('/').slice(1)) {
    const key = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    if (node == null || typeof node !== 'object') break;
    node = node[key];
    if (node && typeof node === 'object' && Number.isInteger(node.line)) line = node.line;
  }
  return line;
}

function describe(err, object) {
  const parts = err.instancePath.split('/').slice(1).map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));
  const where = parts[0] === 'sections' && parts[1]
    ? `section "${parts[1]}"${parts[2] ? ` ${parts.slice(2).join('.')}` : ''}`
    : parts.join('.') || 'artifact';
  switch (err.keyword) {
    case 'required':
      return parts[0] === 'sections' && parts.length === 1
        ? `missing required section "## ${err.params.missingProperty}"`
        : `${where}: missing required property "${err.params.missingProperty}"`;
    case 'minLength': return parts.at(-1) === 'text' && parts[1] ? `section "${parts[1]}" is empty` : `${where} is empty`;
    case 'minItems': return parts.at(-1) === 'items' && parts[1]
      ? `section "${parts[1]}" has no list items (at least ${err.params.limit} required)`
      : `${where} needs at least ${err.params.limit} item(s)`;
    case 'pattern': return `${where} does not match ${err.params.pattern} (found "${parts.reduce((n, p) => (n == null ? n : n[p]), object)}")`;
    case 'const': return `${where} must be ${JSON.stringify(err.params.allowedValue)}`;
    default: return `${where}: ${err.message}`;
  }
}

/** Validate artifact text. Returns { schemaVersion, diagnostics: [{ line, message }], object }. */
export function lintText(schema, text, lineOffset = 0) {
  const object = mapArtifact(text, lineOffset);
  const ajv = createAjv();
  const validate = ajv.compile(schema);
  const fallbackLine = object.titleLine || lineOffset + 1;
  const diagnostics = [...object.problems];
  if (!validate(object)) {
    for (const err of validate.errors) {
      diagnostics.push({ line: lineFor(object, err.instancePath, fallbackLine), message: describe(err, object) });
    }
  }
  diagnostics.sort((a, b) => a.line - b.line);
  return { schemaVersion: schema.schema_version, diagnostics, object };
}

export function lintFile(root, skill, file, { sample = false } = {}) {
  const { schema } = loadSkillSchema(root, skill);
  const text = readFileSync(file, 'utf8');
  if (!sample) return lintText(schema, text, 0);
  const extracted = extractSampleOutput(text);
  if (!extracted) return { schemaVersion: schema.schema_version, diagnostics: [{ line: 1, message: 'no "## Output" section found in this library sample' }], object: null };
  if (extracted.problem) return { schemaVersion: schema.schema_version, diagnostics: [extracted.problem], object: null };
  return lintText(schema, extracted.text, extracted.offset);
}

export function sampleFiles(root, skill) {
  const dir = path.join(root, 'library', 'skill-output-samples', skill);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').sort().map((f) => path.join(dir, f));
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const m = /^--([a-z-]+)(?:=(.*))?$/.exec(argv[i]);
    if (!m) throw new Error(`unrecognized argument: ${argv[i]}`);
    args[m[1]] = m[2] !== undefined ? m[2] : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true);
  }
  return args;
}

function main(argv) {
  let args;
  try { args = parseArgs(argv); } catch (e) { console.error(e.message); return 2; }
  const root = args.root ? path.resolve(args.root) : REPO_ROOT;
  if (typeof args.skill !== 'string' || (!args.artifact && !args.samples)) {
    console.error('usage: node scripts/pm-lint.mjs --skill=<name> (--artifact=<path> [--sample] [--dump] | --samples)\nrun `npm ci` at the repository root first (ajv and js-yaml are root dependencies)');
    return 2;
  }
  try {
    if (args.samples) {
      const files = sampleFiles(root, args.skill);
      if (!files.length) { console.error(`no library samples found for ${args.skill}`); return 2; }
      let passed = 0;
      for (const file of files) {
        const r = lintFile(root, args.skill, file, { sample: true });
        const rel = path.relative(root, file).replace(/\\/g, '/');
        if (r.diagnostics.length) {
          console.log(`✗ ${rel}`);
          for (const d of r.diagnostics) console.log(`    ${rel}:${d.line}: ${d.message}`);
        } else { passed += 1; console.log(`✓ ${rel}`); }
      }
      console.log(`${args.skill}: ${passed}/${files.length} library samples conform (information only)`);
      // REQ-7 asks for one conforming sample per family. Only that floor sets the exit status, so
      // one stale sample does not hide the other families' results.
      console.log(`${args.skill}: REQ-7 floor (at least 1 conforming sample): ${passed >= 1 ? 'met' : 'NOT met'}`);
      return passed >= 1 ? 0 : 1;
    }
    const file = path.resolve(args.artifact);
    if (!existsSync(file)) { console.error(`artifact not found: ${args.artifact}`); return 2; }
    const r = lintFile(root, args.skill, file, { sample: Boolean(args.sample) });
    // With --dump the mapped object owns stdout, so the verdict goes to stderr. The exit status is the same.
    const say = args.dump ? console.error : console.log;
    if (args.dump) console.log(JSON.stringify(r.object, null, 2));
    const rel = path.relative(process.cwd(), file).replace(/\\/g, '/');
    if (!r.diagnostics.length) {
      say(`✓ ${rel} conforms to the ${args.skill} output schema v${r.schemaVersion}`);
      return 0;
    }
    for (const d of r.diagnostics) say(`✗ ${rel}:${d.line}: ${d.message}`);
    say(`FAIL: ${r.diagnostics.length} problem(s) against the ${args.skill} output schema v${r.schemaVersion}`);
    return 1;
  } catch (e) {
    console.error(e.message);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
