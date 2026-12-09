#!/usr/bin/env node
// release-links.mjs - make the release ZIP's links resolve, and verify an extracted ZIP.
//
// Why: skills, docs and the root README link to docs pages with relative paths such
// as ../../site/src/content/docs/concepts/foo.md, and workflows link to the retired
// docs/guides|concepts|reference tree. Those resolve in a git clone and in a
// marketplace install, but the release ZIP ships neither tree, so inside an unzipped
// release they are dead. build-release.sh and build-release.ps1 call this script on
// the staged tree. The in-repo files are never touched.
//
// Usage:
//   node scripts/release-links.mjs <stage-dir> [--version X.Y.Z]
//       Rewrite the links in place. With --version, docs/RESOURCES.md "Repo source"
//       links become GitHub blob URLs pinned to the tag vX.Y.Z; every other link
//       becomes its published-site URL. Exits 1 on a link that cannot be mapped.
//   node scripts/release-links.mjs --check <extracted-zip-dir>
//       Verify an unzipped release: required entries present, no relative link into
//       the docs trees left, every published-site URL is a route in
//       scripts/route-manifest.txt. Used in CI on the exact bytes that get uploaded.
//
// Route knowledge comes from scripts/route-manifest.txt (the baseline that
// check-route-parity.mjs enforces), so exact canonical routes are validated and
// draft pages or misspelled slugs are rejected. Slug rule mirrors
// scripts/remark-resolve-links.mjs. Zero dependencies.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { BASE } from './site-base.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE_ORIGIN = 'https://product-on-purpose.github.io';
export const SITE_PREFIX = `${SITE_ORIGIN}${BASE}/`;
export const DOCS_PREFIX = 'site/src/content/docs/';
const GH = 'https://github.com/product-on-purpose/pm-skills';
// Retired docs/ subtrees that moved under site/src/content/docs/ (Pattern S).
// Any docs/<section>/... path that is not shipped in the archive (docs/internal and
// docs/templates are repo-only and are never aliased). Applied only when the canonical
// route or content page exists; otherwise the link is left for the verifier to flag.
const LEGACY_ALIAS = /^docs\/(?!internal\/|templates\/)[^/]+\/./;
const RESOURCES_FILE = 'docs/RESOURCES.md';

// Required entries of a release ZIP (checked against the extracted archive).
export const REQUIRED_ENTRIES = [
  'library.json',
  '.claude-plugin/plugin.json',
  '.codex-plugin/plugin.json',
  'hooks/hooks.json',
  'package.json',
  'package-lock.json',
  'docs/RESOURCES.md',
  'README.md',
  'QUICKSTART.md',
  'skills',
  'library/skill-output-samples',
  'agents/pm-changelog-curator.md',
  'agents/pm-critic.md',
  'agents/pm-release-conductor.md',
  'agents/pm-skill-auditor.md',
  'agents/pm-skill-router.md',
  'agents/pm-workflow-orchestrator.md',
];
export const FORBIDDEN_ENTRIES = ['docs/internal', 'node_modules'];

const SCHEME_OR_ROOT = /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i;

export function loadRoutes(root = ROOT) {
  const f = resolve(root, 'scripts', 'route-manifest.txt');
  return new Set(readFileSync(f, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
}

function normalizePosix(p) {
  const out = [];
  for (const seg of p.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (out.length && out[out.length - 1] !== '..') out.pop();
      else out.push('..');
    } else out.push(seg);
  }
  return out.join('/');
}

// Same slug rule as remark-resolve-links.mjs toSlug.
export function toSlug(rel) {
  let s = rel.replace(/\/$/, '').replace(/\.(md|mdx)$/i, '');
  if (s.endsWith('/index')) s = s.slice(0, -'/index'.length);
  if (s === 'index') s = '';
  return s;
}

// Special pages build to a flat file, not a directory index (the manifest records /404.html).
const SPECIAL = new Map([['404', '/404.html']]);
function routeFor(slug) {
  if (SPECIAL.has(slug)) return SPECIAL.get(slug);
  return slug ? `/${slug}/index.html` : '/index.html';
}
function urlFor(slug) {
  if (SPECIAL.has(slug)) return SITE_PREFIX + SPECIAL.get(slug).slice(1);
  return `${SITE_PREFIX}${slug ? slug + '/' : ''}`;
}

// The manifest is a committed baseline that can lag a release, so a route is also
// accepted when its content page exists and is not a draft (draft pages do not build).
// Generated pages (skills, workflows, samples, showcase, commands) are manifest-only.
function contentPage(slug, root) {
  const cands = slug
    ? [`${slug}.md`, `${slug}.mdx`, `${slug}/index.md`, `${slug}/index.mdx`]
    : ['index.md', 'index.mdx'];
  for (const c of cands) {
    const f = resolve(root, DOCS_PREFIX, c);
    if (existsSync(f)) {
      const fm = readFileSync(f, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
      return !(fm && /^draft:\s*true\s*(?:#.*)?$/m.test(fm[1]));
    }
  }
  return false;
}
export function routeExists(slug, routes, root = ROOT) {
  // Special pages are accepted only through the manifest, never by source filename.
  return routes.has(routeFor(slug)) || (!SPECIAL.has(slug) && contentPage(slug, root));
}

// ---------------------------------------------------------------------------
// Link scanning. Prefix-aware (blockquote and list markers), fence-aware (char AND
// length), inline-code-aware. Not a full CommonMark parser: indented code blocks and
// exotic nesting are out of scope. Multiline destinations are reported as errors.
// ---------------------------------------------------------------------------
const PREFIX = /^[\s>]*(?:(?:[-*+]|\d+[.)])[ \t]+)?/;
const INLINE = /\]\([ \t]*(<[^>\n]*>|[^)\s<][^)\s]*)((?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'))?)[ \t]*\)/g;
const REFDEF = /^([\s>]*(?:(?:[-*+]|\d+[.)])[ \t]+)?[ \t]{0,3}\[[^\]\n]+\]:[ \t]*)(<[^>\n]*>|[^\s<]\S*)/;
const REFDEF_NEXT_LINE = /^[\s>]*(?:(?:[-*+]|\d+[.)])[ \t]+)?[ \t]{0,3}\[[^\]\n]+\]:[ \t]*$/;
const CODE_SPAN = /(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)/g;

export function scanLinks(text) {
  const links = [];
  const errors = [];
  let fence = null; // { ch, len }
  let offset = 0;
  let lineNo = 0;
  for (const m of text.matchAll(/[^\n]*\n?|$/g)) {
    if (m[0] === '' && m.index >= text.length) break;
    const full = m[0];
    const line = full.replace(/\r?\n$/, '');
    const base = offset;
    offset += full.length;
    lineNo += 1;
    const prefix = line.match(PREFIX)[0];
    const body = line.slice(prefix.length);
    const f = body.match(/^(`{3,}|~{3,})(.*)$/);
    const depth = (prefix.match(/>/g) || []).length;
    if (fence && line.trim() !== '' && (depth < fence.depth || (fence.depth === 0 && fence.indent > 0 && prefix.length < fence.indent))) {
      fence = null; // the quote or list item that held the fence has ended
    }
    if (fence && fence.depth > 0 && line.trim() === '') fence = null; // a blank line ends a blockquote
    if (fence) {
      if (f && f[1][0] === fence.ch && f[1].length >= fence.len && f[2].trim() === '') fence = null;
      continue;
    }
    if (f && !(f[1][0] === '`' && f[2].includes('`'))) {
      fence = { ch: f[1][0], len: f[1].length, depth, indent: depth === 0 ? prefix.length : 0 };
      continue;
    }
    const masked = line.replace(CODE_SPAN, (s) => ' '.repeat(s.length));
    let any = false;
    const rd = masked.match(REFDEF);
    if (rd) {
      const raw = rd[2];
      const start = base + rd[1].length;
      links.push({ start, end: start + raw.length, raw, line: lineNo });
      any = true;
    } else if (REFDEF_NEXT_LINE.test(masked)) {
      errors.push({ line: lineNo, error: 'reference definition destination on the next line' });
    }
    for (const im of masked.matchAll(INLINE)) {
      const raw = im[1];
      const start = base + im.index + im[0].indexOf(raw, 2);
      links.push({ start, end: start + raw.length, raw, line: lineNo });
      any = true;
    }
    const open = /\]\(([^)]*)$/.exec(masked);
    if (open && !any) {
      const rest = open[1].trim();
      if (rest === '' || rest.startsWith('<') || /docs\//.test(rest)) {
        errors.push({ line: lineNo, error: 'link destination continues on the next line' });
      }
    } else if (open) {
      const rest = open[1].trim();
      if (rest === '' || rest.startsWith('<')) {
        errors.push({ line: lineNo, error: 'link destination continues on the next line' });
      }
    }
  }
  return { links, errors };
}

// ---------------------------------------------------------------------------
// Mapping
// ---------------------------------------------------------------------------

// Where does a relative target point, if into the docs trees? Returns the content
// path relative to site/src/content/docs/ plus the fragment, or null.
function docsTarget(target, fileRel, stageHas) {
  const hashIdx = target.search(/[#?]/);
  const clean = hashIdx === -1 ? target : target.slice(0, hashIdx);
  const frag = hashIdx === -1 ? '' : target.slice(hashIdx);
  if (!clean || SCHEME_OR_ROOT.test(clean)) return null;
  const fileDir = fileRel.includes('/') ? fileRel.slice(0, fileRel.lastIndexOf('/')) : '';
  const resolved = normalizePosix(`${fileDir}/${clean}`);
  if (resolved.startsWith(DOCS_PREFIX)) return { rel: resolved.slice(DOCS_PREFIX.length), frag, resolved };
  if (resolved + '/' === DOCS_PREFIX) return { rel: '', frag, resolved };
  if (resolved === 'site') return { home: true, frag };
  if (LEGACY_ALIAS.test(resolved) && !stageHas(resolved)) {
    const rel = resolved.slice('docs/'.length);
    return { rel, frag, resolved: DOCS_PREFIX + rel, alias: true };
  }
  return null;
}

// A relative link to a repo file or folder that the archive does not ship (for example
// docs/internal/..., LICENSE, CONTRIBUTING.md) points at its GitHub source on main.
function repoOnlyTarget(target, fileRel, { root, stageHas }) {
  const hashIdx = target.search(/[#?]/);
  const clean = hashIdx === -1 ? target : target.slice(0, hashIdx);
  const frag = hashIdx === -1 ? '' : target.slice(hashIdx);
  if (!clean || SCHEME_OR_ROOT.test(clean) || /[{}<>$"\[]/.test(clean)) return null;
  let decoded = clean;
  try { decoded = decodeURIComponent(clean); } catch { /* keep raw */ }
  const fileDir = fileRel.includes('/') ? fileRel.slice(0, fileRel.lastIndexOf('/')) : '';
  const resolved = normalizePosix(`${fileDir}/${decoded}`);
  if (!resolved || resolved.startsWith('..') || stageHas(resolved)) return null;
  const f = resolve(root, resolved);
  if (!existsSync(f)) return null;
  const kind = statSync(f).isDirectory() ? 'tree' : 'blob';
  return { url: `${GH}/${kind}/main/${resolved}${frag}`, kind: 'source' };
}

// Map one link target found in fileRel (posix, relative to the stage root).
// ctx: { root, routes, stageHas, version }. Returns null (not a docs link),
// { url, kind } or { error }.
export function mapLink(target, fileRel, ctx = {}) {
  const root = ctx.root || ROOT;
  const routes = ctx.routes || loadRoutes(root);
  const stageHas = ctx.stageHas || ((p) => existsSync(resolve(root, p)));
  const t = docsTarget(target, fileRel, stageHas);
  if (!t) return repoOnlyTarget(target, fileRel, { root, stageHas });
  if (t.home) return { url: SITE_PREFIX + t.frag, kind: 'page' };
  if (t.alias && !routeExists(toSlug(t.rel), routes, root) && !existsSync(resolve(root, t.resolved))) return null;
  const isPage = t.rel === '' || /\.(md|mdx)$/i.test(t.rel) || !/\.[a-z0-9]+$/i.test(t.rel);
  if (!isPage) {
    if (existsSync(resolve(root, t.resolved))) {
      return { url: `${GH}/blob/main/${t.resolved}${t.frag}`, kind: 'source' };
    }
    return { error: `no file for ${t.resolved}` };
  }
  const slug = toSlug(t.rel);
  if (!routeExists(slug, routes, root)) {
    return { error: `no published route ${routeFor(slug)} for ${t.resolved}` };
  }
  if (fileRel === RESOURCES_FILE && ctx.version) {
    if (existsSync(resolve(root, t.resolved))) return { url: `${GH}/blob/v${ctx.version}/${t.resolved}${t.frag}`, kind: 'source-pinned' };
    // Generated page with no source file of its own: fall through to the live page.
  }
  return { url: `${urlFor(slug)}${t.frag}`, kind: 'page' };
}

// Rewrite one Markdown document. Line endings and every character outside a
// rewritten destination are preserved.
export function rewriteDocsLinks(text, fileRel, ctx = {}) {
  const { links, errors: scanErrors } = scanLinks(text);
  const rewritten = [];
  const errors = scanErrors.map((e) => ({ file: fileRel, target: `line ${e.line}`, error: e.error }));
  let out = text;
  for (const l of [...links].reverse()) {
    const angled = l.raw.startsWith('<') && l.raw.endsWith('>');
    const target = angled ? l.raw.slice(1, -1) : l.raw;
    const m = mapLink(target, fileRel, ctx);
    if (!m) continue;
    if (m.error) {
      errors.push({ file: fileRel, target, error: m.error });
      continue;
    }
    rewritten.unshift({ file: fileRel, target, url: m.url, kind: m.kind });
    out = out.slice(0, l.start) + (angled ? `<${m.url}>` : m.url) + out.slice(l.end);
  }
  return { text: out, rewritten, errors };
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(md|mdx)$/i.test(name)) yield p;
  }
}
const relOf = (stage, file) => file.slice(stage.length + 1).split(/[\\/]/).join('/');

// Rewrite every Markdown file under stageDir in place.
export function rewriteTree(stageDir, root = ROOT, opts = {}) {
  const stage = resolve(stageDir);
  const ctx = {
    root,
    routes: loadRoutes(root),
    version: opts.version,
    stageHas: (p) => existsSync(resolve(stage, p)),
  };
  const all = { files: 0, rewritten: [], errors: [] };
  for (const file of walk(stage)) {
    const rel = relOf(stage, file);
    const src = readFileSync(file, 'utf8');
    const r = rewriteDocsLinks(src, rel, ctx);
    all.rewritten.push(...r.rewritten);
    all.errors.push(...r.errors);
    if (r.text !== src) {
      writeFileSync(file, r.text, 'utf8');
      all.files += 1;
    }
  }
  return all;
}

// A relative link whose target is not in the archive. Placeholders, schemes, anchors and
// site-root links are not relative file links and are ignored.
function missingRelative(target, fileRel, stage) {
  // Templates, examples and sample outputs show illustrative links to files the reader
  // would create, so their relative targets are not expected to exist.
  if (/^skills\/[^/]+\/references\/(?:EXAMPLE|TEMPLATE)\.md$/.test(fileRel)) return false;
  if (fileRel.startsWith('library/skill-output-samples/')) return false;
  const clean = target.replace(/[#?].*$/, '');
  if (!clean || SCHEME_OR_ROOT.test(clean) || /[{}<>$"\[]/.test(clean)) return false;
  let decoded = clean;
  try { decoded = decodeURIComponent(clean); } catch { /* keep raw */ }
  const fileDir = fileRel.includes('/') ? fileRel.slice(0, fileRel.lastIndexOf('/')) : '';
  const resolved = normalizePosix(`${fileDir}/${decoded}`);
  if (resolved === '') return false;
  return resolved.startsWith('..') || !existsSync(resolve(stage, resolved));
}

// Verify the links of an unzipped release (or staged tree).
export function checkTree(dir, root = ROOT) {
  const stage = resolve(dir);
  const routes = loadRoutes(root);
  const ctx = { root, routes, stageHas: (p) => existsSync(resolve(stage, p)) };
  const out = { files: 0, urls: 0, remaining: [], badUrls: [] };
  for (const file of walk(stage)) {
    const rel = relOf(stage, file);
    const { links, errors } = scanLinks(readFileSync(file, 'utf8'));
    out.files += 1;
    for (const e of errors) out.remaining.push({ file: rel, error: `line ${e.line}: ${e.error}` });
    for (const l of links) {
      const target = l.raw.replace(/^<|>$/g, '');
      if (target.startsWith(SITE_PREFIX)) {
        out.urls += 1;
        const path = target.slice(SITE_PREFIX.length).replace(/[#?].*$/, '');
        // A flat file URL (such as 404.html) must match its exact manifest path; a
        // directory URL maps to its index route.
        const ok = /\.[a-z0-9]+$/i.test(path)
          ? routes.has(`/${path}`)
          : !SPECIAL.has(path.replace(/\/$/, '')) && routeExists(path.replace(/\/$/, ''), routes, root);
        if (!ok) out.badUrls.push({ file: rel, url: target });
      } else if (mapLink(target, rel, ctx)) {
        out.remaining.push({ file: rel, error: `relative docs link left: ${target}` });
      } else {
        const gone = missingRelative(target, rel, stage);
        if (gone) out.remaining.push({ file: rel, error: `relative link target absent from the archive: ${target}` });
      }
    }
  }
  return out;
}

// Verify required and forbidden entries in an extracted archive.
// version: when given, both plugin manifests must carry exactly that version.
export function checkEntries(dir, version) {
  const stage = resolve(dir);
  const missing = REQUIRED_ENTRIES.filter((e) => !existsSync(resolve(stage, e)));
  const forbidden = FORBIDDEN_ENTRIES.filter((e) => existsSync(resolve(stage, e)));
  const manifestProblems = [];
  for (const m of ['.claude-plugin/plugin.json', '.codex-plugin/plugin.json']) {
    const f = resolve(stage, m);
    if (!existsSync(f)) continue; // already reported as missing
    if (!statSync(f).isFile()) { manifestProblems.push(`${m} is not a regular file`); continue; }
    try {
      const v = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')).version;
      if (typeof v !== 'string' || !v) manifestProblems.push(`${m} has no version`);
      else if (version && v !== version) manifestProblems.push(`${m} version ${v} does not match release ${version}`);
    } catch (e) {
      manifestProblems.push(`${m} does not parse: ${e.message}`);
    }
  }
  return { missing, forbidden, manifestProblems };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const vi = args.indexOf('--version');
  const version = vi === -1 ? undefined : args[vi + 1];
  const rest = vi === -1 ? args : args.filter((a, i) => i !== vi && i !== vi + 1);
  const checkMode = rest[0] === '--check';
  const dir = checkMode ? rest[1] : rest[0];
  if (!dir) {
    console.error('usage: node scripts/release-links.mjs [--check] <dir> [--version X.Y.Z]');
    process.exit(2);
  }
  if (checkMode) {
    const e = checkEntries(dir, version);
    const c = checkTree(dir);
    console.log(
      `release-links --check: ${c.files} Markdown file(s), ${c.urls} site URL(s), ` +
        `${c.remaining.length} link problem(s), ${c.badUrls.length} URL(s) without a published route, ` +
        `${e.missing.length} missing and ${e.forbidden.length} forbidden entr${e.missing.length + e.forbidden.length === 1 ? 'y' : 'ies'}`,
    );
    for (const x of e.missing) console.error(`  missing entry: ${x}`);
    for (const x of e.forbidden) console.error(`  forbidden entry: ${x}`);
    for (const x of e.manifestProblems) console.error(`  manifest: ${x}`);
    for (const x of c.remaining) console.error(`  ${x.file}: ${x.error}`);
    for (const x of c.badUrls) console.error(`  no route: ${x.file}: ${x.url}`);
    process.exit(e.missing.length || e.forbidden.length || e.manifestProblems.length || c.remaining.length || c.badUrls.length ? 1 : 0);
  }
  const r = rewriteTree(dir, ROOT, { version });
  console.log(`release-links: rewrote ${r.rewritten.length} link(s) in ${r.files} file(s)`);
  if (r.errors.length) {
    for (const e of r.errors) console.error(`release-links: ${e.file}: ${e.target}: ${e.error}`);
    process.exit(1);
  }
}
