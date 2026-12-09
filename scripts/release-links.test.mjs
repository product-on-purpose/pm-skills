import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkEntries,
  checkTree,
  mapLink,
  rewriteDocsLinks,
  rewriteTree,
  scanLinks,
  toSlug,
} from './release-links.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://product-on-purpose.github.io/pm-skills';
const noStage = { root: ROOT, stageHas: () => false };

function scratch(files) {
  const dir = mkdtempSync(join(tmpdir(), 'release-links-'));
  for (const [rel, body] of Object.entries(files)) {
    const p = join(dir, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, body);
  }
  return dir;
}

test('toSlug mirrors the remark resolver', () => {
  assert.equal(toSlug('concepts/foo.md'), 'concepts/foo');
  assert.equal(toSlug('getting-started/index.md'), 'getting-started');
  assert.equal(toSlug('index.mdx'), '');
});

test('mapLink rewrites a docs page link, keeps the anchor, adds the trailing slash', () => {
  const m = mapLink('../../site/src/content/docs/getting-started/platforms.md#claude', 'skills/a/SKILL.md', noStage);
  assert.equal(m.url, `${SITE}/getting-started/platforms/#claude`);
  assert.equal(m.kind, 'page');
  assert.equal(
    mapLink('../site/src/content/docs/getting-started/index.md', 'docs/X.md', noStage).url,
    `${SITE}/getting-started/`,
  );
});

test('mapLink leaves non-docs, external and anchor links alone', () => {
  assert.equal(mapLink('../other-skill/SKILL.md', 'skills/a/SKILL.md', noStage), null);
  assert.equal(mapLink('https://example.com/site/src/content/docs/x.md', 'README.md', noStage), null);
  assert.equal(mapLink('#section', 'README.md', noStage), null);
});

test('route validation uses exact manifest routes: workflows index ok, typo and draft tags page rejected', () => {
  const ok = mapLink('../site/src/content/docs/workflows/index.md', '_workflows/a.md', noStage);
  assert.equal(ok.url, `${SITE}/workflows/`);
  assert.equal(mapLink('../site/src/content/docs/workflows/feature-kickoff.md', '_workflows/a.md', noStage).kind, 'page');
  assert.match(mapLink('../site/src/content/docs/workflows/feature-kickof.md', '_workflows/a.md', noStage).error, /no published route/);
  assert.match(mapLink('site/src/content/docs/tags.md', 'README.md', noStage).error, /no published route/);
});

test('legacy docs/guides alias resolves when the staged target is absent (foundation-to-design regression)', () => {
  const src = readFileSync(join(ROOT, '_workflows', 'foundation-to-design.md'), 'utf8');
  const r = rewriteDocsLinks(src, '_workflows/foundation-to-design.md', noStage);
  assert.deepEqual(r.errors, []);
  const urls = r.rewritten.map((x) => x.url);
  assert.ok(urls.includes(`${SITE}/guides/using-foundation-sprint/`));
  assert.ok(urls.includes(`${SITE}/guides/using-design-sprint/`));
  // A staged file that really exists is not aliased.
  assert.equal(mapLink('../docs/guides/x.md', '_workflows/a.md', { root: ROOT, stageHas: () => true }), null);
});

test('rewrite handles inline, titled, angle-bracket, reference and blockquote links; skips code; keeps CRLF', () => {
  const D = '../../site/src/content/docs/getting-started';
  const src = [
    `See [a](${D}/platforms.md#x) and [b](../other/SKILL.md).`,
    `[ref]: ${D}/quickstart.md`,
    `[t](${D}/quickstart.md "Quick")`,
    `> [Guide][g]`,
    `> [g]: <${D}/platforms.md#claude-code> "Title"`,
    `- [item](<${D}/platforms.md#frag> 'T')`,
    `1. [n](${D}/index.md)`,
    'inline `[c](' + D + '/platforms.md)` code',
    '````md',
    '```',
    `[d](${D}/platforms.md)`,
    '```',
    `[e](${D}/platforms.md)`,
    '````',
    '',
  ].join('\r\n');
  const r = rewriteDocsLinks(src, 'skills/x/SKILL.md', noStage);
  assert.deepEqual(r.errors, []);
  assert.equal(r.rewritten.length, 6);
  assert.ok(r.text.includes(`[a](${SITE}/getting-started/platforms/#x)`));
  assert.ok(r.text.includes('[b](../other/SKILL.md)'));
  assert.ok(r.text.includes(`> [g]: <${SITE}/getting-started/platforms/#claude-code> "Title"`));
  assert.ok(r.text.includes(`[item](<${SITE}/getting-started/platforms/#frag> 'T')`));
  assert.ok(r.text.includes(`[t](${SITE}/getting-started/quickstart/ "Quick")`));
  assert.ok(r.text.includes(`[c](${D}/platforms.md)`), 'inline code untouched');
  assert.ok(r.text.includes(`[d](${D}/platforms.md)`), 'nested fence content untouched');
  assert.ok(r.text.includes(`[e](${D}/platforms.md)`), 'outer fence not closed early');
  assert.equal(r.text.replace(/\r\n/g, '').includes('\n'), false);
});

test('multiline link destinations fail loudly', () => {
  const a = scanLinks('see [x](\n../site/src/content/docs/guides/a.md)\n');
  assert.equal(a.errors.length, 1);
  const b = scanLinks('[g]:\n  ../site/src/content/docs/guides/a.md\n');
  assert.equal(b.errors.length, 1);
  const r = rewriteDocsLinks('see [x](\n../site/src/content/docs/guides/a.md)\n', 'docs/a.md', noStage);
  assert.equal(r.errors.length, 1);
});

test('the frontmatter-schema.yaml link becomes a source URL and then passes the check', () => {
  const dir = scratch({
    'skills/a/SKILL.md': '[s](../../site/src/content/docs/reference/frontmatter-schema.yaml)\n',
  });
  try {
    const r = rewriteTree(dir, ROOT);
    assert.deepEqual(r.errors, []);
    assert.equal(r.rewritten[0].kind, 'source');
    const c = checkTree(dir, ROOT);
    assert.deepEqual(c.remaining, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('nested-fence example from agents/pm-skill-auditor.md survives rewrite and check', () => {
  const src = readFileSync(join(ROOT, 'agents', 'pm-skill-auditor.md'), 'utf8');
  const dir = scratch({ 'agents/pm-skill-auditor.md': src });
  try {
    const r = rewriteTree(dir, ROOT);
    assert.deepEqual(r.errors, []);
    assert.equal(readFileSync(join(dir, 'agents', 'pm-skill-auditor.md'), 'utf8'), src);
    assert.deepEqual(checkTree(dir, ROOT).remaining, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('RESOURCES.md repo-source links are pinned to the release tag, other files go to the site', () => {
  const link = '../site/src/content/docs/getting-started/platforms.md';
  const ctx = { ...noStage, version: '9.9.9' };
  const a = mapLink(link, 'docs/RESOURCES.md', ctx);
  assert.equal(
    a.url,
    'https://github.com/product-on-purpose/pm-skills/blob/v9.9.9/site/src/content/docs/getting-started/platforms.md',
  );
  assert.equal(mapLink('../' + link, 'skills/a/SKILL.md', ctx).kind, 'page');
});

test('staged skills, docs, workflows, agents and README: clean after rewrite and check', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-links-'));
  try {
    for (const d of ['skills', 'docs', '_workflows', 'agents', 'commands']) {
      cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    }
    rmSync(join(dir, 'docs', 'internal'), { recursive: true, force: true });
    cpSync(join(ROOT, 'README.md'), join(dir, 'README.md'));
    const before = readFileSync(join(ROOT, 'skills', 'deliver-prd', 'HISTORY.md'), 'utf8');
    const r = rewriteTree(dir, ROOT, { version: '0.0.0-test' });
    assert.deepEqual(r.errors, []);
    assert.ok(r.rewritten.length > 100);
    const c = checkTree(dir, ROOT);
    assert.deepEqual(c.remaining, []);
    assert.deepEqual(c.badUrls, []);
    assert.equal(readFileSync(join(ROOT, 'skills', 'deliver-prd', 'HISTORY.md'), 'utf8'), before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('checkTree flags a surviving relative link, an alias link and a URL with no route', () => {
  const dir = scratch({
    'skills/x.md': [
      '[a](../site/src/content/docs/concepts/foo.md)',
      '[b](../docs/guides/using-skills.md)',
      `[c](${SITE}/concepts/not-a-page/)`,
      `[d](${SITE}/tags/)`,
      '',
    ].join('\n'),
  });
  try {
    const c = checkTree(dir, ROOT);
    assert.equal(c.remaining.length, 2);
    assert.equal(c.badUrls.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('checkEntries reports missing and forbidden entries in an extracted archive', () => {
  const dir = scratch({ 'README.md': 'x\n', 'docs/internal/a.md': 'x\n' });
  try {
    const e = checkEntries(dir);
    assert.ok(e.missing.includes('package.json'));
    assert.ok(e.missing.includes('package-lock.json'));
    assert.deepEqual(e.forbidden, ['docs/internal']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('legacy docs/contributing and docs/releases links map to canonical routes; ../site/ maps to the homepage', () => {
  const ctx = { root: ROOT, stageHas: () => false };
  assert.equal(
    mapLink('../../docs/contributing/release-runbook.md', 'library/sub-agent-samples/README.md', ctx).url,
    `${SITE}/contributing/release-runbook/`,
  );
  assert.equal(
    mapLink('../../docs/releases/Release_v2.24.0.md', 'skills/foundation-prioritized-action-plan/HISTORY.md', ctx).url,
    `${SITE}/releases/Release_v2.24.0/`,
  );
  assert.equal(mapLink('../site/', 'docs/RESOURCES.md', ctx).url, `${SITE}/`);
  // A target present in the archive is kept.
  assert.equal(mapLink('../../docs/contributing/release-runbook.md', 'library/x/README.md', { root: ROOT, stageHas: () => true }), null);
});

test('repo-only targets map to GitHub source; the verifier flags a relative link absent from the archive', () => {
  const ctx = { root: ROOT, stageHas: () => false };
  const m = mapLink('../../docs/internal/skill-versioning.md', 'skills/deliver-prd/HISTORY.md', ctx);
  assert.equal(m.url, 'https://github.com/product-on-purpose/pm-skills/blob/main/docs/internal/skill-versioning.md');
  const dir = scratch({ 'skills/a/SKILL.md': '[x](references/nope.md) [y](./SKILL.md) [z](https://example.com/a)\n' });
  try {
    const c = checkTree(dir, ROOT);
    assert.equal(c.remaining.length, 1);
    assert.match(c.remaining[0].error, /absent from the archive/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('404 is validated through the manifest only, and a draft with a trailing comment is a draft', () => {
  const ctx = { root: ROOT, stageHas: () => false };
  assert.equal(mapLink('site/src/content/docs/404.md', 'README.md', ctx).url, `${SITE}/404.html`);
  const dir = scratch({
    'site/src/content/docs/pending.md': '---\ntitle: P\ndraft: true # pending\n---\n',
    'site/src/content/docs/live.md': '---\ntitle: L\ndraft: false\n---\n',
  });
  try {
    const c = { root: dir, routes: new Set(['/404.html']), stageHas: () => false };
    assert.match(mapLink('site/src/content/docs/pending.md', 'README.md', c).error, /no published route/);
    assert.equal(mapLink('site/src/content/docs/live.md', 'README.md', c).url, `${SITE}/live/`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a fence inside a blockquote or list item ends with its container', () => {
  const D = 'site/src/content/docs/getting-started/platforms.md';
  const quoted = ['> ```', '> [in](' + D + ')', '', `See [after](${D}).`, ''].join('\n');
  const r = rewriteDocsLinks(quoted, 'README.md', noStage);
  assert.equal(r.rewritten.length, 1);
  assert.ok(r.text.includes(`[in](${D})`));
  assert.ok(r.text.includes(`[after](${SITE}/getting-started/platforms/)`));
  const listed = ['- item', '  ```', `  [in](${D})`, '', `[after](${D})`, ''].join('\n');
  const r2 = rewriteDocsLinks(listed, 'README.md', noStage);
  assert.equal(r2.rewritten.length, 1);
});

test('checkEntries requires both plugin manifests as parseable files with the release version', () => {
  const dir = scratch({
    '.claude-plugin/plugin.json': '{"version":"1.2.3"}',
    '.codex-plugin/plugin.json': '{"version":"1.2.2"}',
  });
  try {
    assert.deepEqual(checkEntries(dir).manifestProblems, []);
    assert.equal(checkEntries(dir, '1.2.3').manifestProblems.length, 1);
    rmSync(join(dir, '.codex-plugin'), { recursive: true });
    assert.ok(checkEntries(dir).missing.includes('.codex-plugin/plugin.json'));
    writeFileSync(join(dir, '.claude-plugin', 'plugin.json'), '{bad');
    assert.match(checkEntries(dir).manifestProblems[0], /does not parse/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('flat-file URLs match their exact manifest path: /404.html accepted, /404/ rejected', () => {
  const dir = scratch({ 'a.md': `[ok](${SITE}/404.html) [bad](${SITE}/404/) [bad2](${SITE}/nope.html)\n` });
  try {
    const c = checkTree(dir, ROOT);
    assert.deepEqual(c.badUrls.map((x) => x.url), [`${SITE}/404/`, `${SITE}/nope.html`]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the verifier reads plugin manifests that start with a BOM', () => {
  const dir = scratch({
    '.claude-plugin/plugin.json': '﻿{"version":"1.2.3"}',
    '.codex-plugin/plugin.json': '{"version":"1.2.3"}',
  });
  try {
    assert.deepEqual(checkEntries(dir, '1.2.3').manifestProblems, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
