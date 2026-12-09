#!/usr/bin/env node
// release-links.mjs - rewrite relative links into the docs site content tree to
// absolute published-site URLs, for the release ZIP only.
//
// Why: skills, docs and the root README link to docs pages with relative paths
// such as ../../site/src/content/docs/concepts/foo.md. Those links resolve in a git
// clone and in a marketplace install, but the release ZIP does not ship
// site/src/content/docs/, so inside an unzipped release they are dead. The ZIP
// build (build-release.sh and build-release.ps1) calls this script on the staged
// tree. The in-repo files are never touched.
//
// Usage: node scripts/release-links.mjs <stage-dir>
//   Rewrites every Markdown link in the staged tree whose resolved target lies under
//   site/src/content/docs/. Prints a one-line summary. Exits 1 if a link cannot be
//   mapped to an existing docs page or source file (so a bad link fails the build).
//
// The route logic mirrors scripts/remark-resolve-links.mjs (toSlug, trailing slash,
// base path from scripts/site-base.mjs). Zero dependencies.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { BASE } from './site-base.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE_ORIGIN = 'https://product-on-purpose.github.io';
export const DOCS_PREFIX = 'site/src/content/docs/';
const GH = 'https://github.com/product-on-purpose/pm-skills';
// Docs sections that scripts/gen-site.mjs generates (gitignored), so they may be
// absent from a clean checkout even though the route exists on the built site.
const GENERATED_PREFIXES = ['skills/', 'workflows/', 'samples/', 'showcase/', 'reference/commands'];

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|#|\/\/|\/)/i;

function normalizePosix(p) {
  const out = [];
  for (const seg of p.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (out.length && out[out.length - 1] !== '..') out.pop();
      else out.push('..');
    } else {
      out.push(seg);
    }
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

function isGenerated(rel) {
  return GENERATED_PREFIXES.some((p) => rel.startsWith(p));
}

// Does a docs content path (relative to site/src/content/docs/) have a page?
export function docsPageExists(rel, root = ROOT) {
  const slug = toSlug(rel);
  const cands = [`${slug}.md`, `${slug}.mdx`, `${slug}/index.md`, `${slug}/index.mdx`];
  if (slug === '') cands.push('index.md', 'index.mdx');
  if (cands.some((c) => existsSync(resolve(root, DOCS_PREFIX, c)))) return true;
  return isGenerated(rel);
}

// Map one link target (as authored, with optional #fragment) found in a file at
// fileRel (posix, relative to the repo/stage root). Returns
// { url, kind: 'page'|'source' } when the link points into the docs content tree,
// null when it is not such a link, or { error } when it is but cannot be mapped.
export function mapLink(target, fileRel, root = ROOT) {
  const hashIdx = target.search(/[#?]/);
  const clean = hashIdx === -1 ? target : target.slice(0, hashIdx);
  const frag = hashIdx === -1 ? '' : target.slice(hashIdx);
  if (!clean || EXTERNAL.test(clean)) return null;
  const fileDir = fileRel.includes('/') ? fileRel.slice(0, fileRel.lastIndexOf('/')) : '';
  const resolved = normalizePosix(`${fileDir}/${clean}`);
  const isDir = resolved + '/' === DOCS_PREFIX;
  if (!resolved.startsWith(DOCS_PREFIX) && !isDir) return null;
  const rel = isDir ? '' : resolved.slice(DOCS_PREFIX.length);
  if (/\.(md|mdx)$/i.test(rel) || rel === '' || !/\.[a-z0-9]+$/i.test(rel)) {
    if (!docsPageExists(rel, root)) return { error: `no docs page for ${resolved}` };
    const slug = toSlug(rel);
    return { url: `${SITE_ORIGIN}${BASE}/${slug ? slug + '/' : ''}${frag}`, kind: 'page' };
  }
  // A non-page asset in the content tree (for example a schema yaml): link to its source.
  if (existsSync(resolve(root, resolved))) {
    return { url: `${GH}/blob/main/${resolved}${frag}`, kind: 'source' };
  }
  return { error: `no file for ${resolved}` };
}

const INLINE = /\]\(\s*(<[^>\n]+>|[^)\s]+)((?:\s+(?:"[^"\n]*"|'[^'\n]*'))?)\s*\)/g;
const REFDEF = /^(\s{0,3}\[[^\]\n]+\]:\s*)(<[^>\n]+>|\S+)/gm;

// Rewrite a Markdown document. Fenced code blocks are left alone. Line endings and
// every character outside a rewritten link target are preserved.
export function rewriteDocsLinks(text, fileRel, root = ROOT) {
  const rewritten = [];
  const errors = [];
  const fix = (raw) => {
    const angled = raw.startsWith('<') && raw.endsWith('>');
    const target = angled ? raw.slice(1, -1) : raw;
    const m = mapLink(target, fileRel, root);
    if (!m) return raw;
    if (m.error) {
      errors.push({ file: fileRel, target, error: m.error });
      return raw;
    }
    rewritten.push({ file: fileRel, target, url: m.url, kind: m.kind });
    return angled ? `<${m.url}>` : m.url;
  };
  // Split into lines keeping terminators, toggle on fences.
  const parts = text.split(/(\r\n|\n)/);
  let fence = null;
  for (let i = 0; i < parts.length; i += 2) {
    const line = parts[i];
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (f) {
      if (!fence) fence = f[1][0];
      else if (f[1][0] === fence) fence = null;
      continue;
    }
    if (fence) continue;
    let next = line.replace(INLINE, (all, raw, title) => `](${fix(raw)}${title})`);
    next = next.replace(REFDEF, (all, pre, raw) => `${pre}${fix(raw)}`);
    parts[i] = next;
  }
  return { text: parts.join(''), rewritten, errors };
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (/\.(md|mdx)$/i.test(name)) yield p;
  }
}

// Rewrite every Markdown file under stageDir in place. Docs content links are
// resolved against the repo root (the stage mirrors the repo layout).
export function rewriteTree(stageDir, root = ROOT) {
  const stage = resolve(stageDir);
  const all = { files: 0, rewritten: [], errors: [] };
  for (const file of walk(stage)) {
    const rel = file.slice(stage.length + 1).split(/[\\/]/).join('/');
    const src = readFileSync(file, 'utf8');
    if (!src.includes('content/docs')) continue;
    const r = rewriteDocsLinks(src, rel, root);
    all.rewritten.push(...r.rewritten);
    all.errors.push(...r.errors);
    if (r.text !== src) {
      writeFileSync(file, r.text, 'utf8');
      all.files += 1;
    }
  }
  return all;
}

// Verify an unzipped release (or staged tree): no relative link into the docs
// content tree remains, and every published-site URL points at a page that exists in
// site/src/content/docs/ (or at a generated section). Returns the problems found.
export function checkTree(dir, root = ROOT) {
  const base = SITE_ORIGIN + BASE + '/';
  const raw = /\]\([^)]*site\/src\/content\/docs|^\s{0,3}\[[^\]\n]+\]:\s*\S*site\/src\/content\/docs/m;
  const stage = resolve(dir);
  const out = { files: 0, urls: 0, remaining: [], badUrls: [] };
  for (const file of walk(stage)) {
    const rel = file.slice(stage.length + 1).split(/[\\/]/).join('/');
    const src = readFileSync(file, 'utf8');
    out.files += 1;
    if (raw.test(src)) out.remaining.push({ file: rel, error: 'raw site/src/content/docs link target' });
    for (const m of src.matchAll(INLINE)) {
      const target = m[1].replace(/^<|>$/g, '');
      if (!target.startsWith(base)) continue;
      out.urls += 1;
      const slug = target.slice(base.length).replace(/[#?].*$/, '').replace(/\/$/, '');
      if (!docsPageExists(slug, root)) out.badUrls.push({ file: rel, url: target });
    }
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const checkMode = args[0] === '--check';
  const dir = checkMode ? args[1] : args[0];
  if (!dir) {
    console.error('usage: node scripts/release-links.mjs [--check] <dir>');
    process.exit(2);
  }
  if (checkMode) {
    const c = checkTree(dir);
    console.log(`release-links --check: ${c.files} Markdown file(s), ${c.urls} site URL(s), ${c.remaining.length} relative docs link(s) left, ${c.badUrls.length} URL(s) without a docs page`);
    for (const e of c.remaining) console.error(`  left: ${e.file}: ${e.error}`);
    for (const e of c.badUrls) console.error(`  no page: ${e.file}: ${e.url}`);
    process.exit(c.remaining.length || c.badUrls.length ? 1 : 0);
  }
  const r = rewriteTree(dir);
  console.log(`release-links: rewrote ${r.rewritten.length} link(s) in ${r.files} file(s)`);
  if (r.errors.length) {
    for (const e of r.errors) console.error(`release-links: ${e.file}: ${e.target}: ${e.error}`);
    process.exit(1);
  }
}
