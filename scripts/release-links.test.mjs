import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkTree, mapLink, rewriteDocsLinks, rewriteTree, toSlug } from './release-links.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://product-on-purpose.github.io/pm-skills';

test('toSlug mirrors the remark resolver', () => {
  assert.equal(toSlug('concepts/foo.md'), 'concepts/foo');
  assert.equal(toSlug('getting-started/index.md'), 'getting-started');
  assert.equal(toSlug('index.mdx'), '');
});

test('mapLink rewrites a docs page link, keeps the anchor, adds the trailing slash', () => {
  const m = mapLink(
    '../../site/src/content/docs/getting-started/platforms.md#claude',
    'skills/deliver-prd/SKILL.md',
    ROOT,
  );
  assert.equal(m.url, `${SITE}/getting-started/platforms/#claude`);
  assert.equal(m.kind, 'page');
});

test('mapLink maps an index page to its directory route', () => {
  const m = mapLink('../site/src/content/docs/getting-started/index.md', 'docs/RESOURCES.md', ROOT);
  assert.equal(m.url, `${SITE}/getting-started/`);
});

test('mapLink leaves non-docs, external and anchor links alone', () => {
  assert.equal(mapLink('../other-skill/SKILL.md', 'skills/a/SKILL.md', ROOT), null);
  assert.equal(mapLink('references/TEMPLATE.md', 'skills/a/SKILL.md', ROOT), null);
  assert.equal(mapLink('https://example.com/site/src/content/docs/x.md', 'README.md', ROOT), null);
  assert.equal(mapLink('#section', 'README.md', ROOT), null);
});

test('mapLink reports a link into the docs tree that has no page', () => {
  const m = mapLink('site/src/content/docs/concepts/does-not-exist.md', 'README.md', ROOT);
  assert.match(m.error, /no docs page/);
});

test('rewriteDocsLinks handles inline, reference-style and titled links, skips fences, keeps CRLF', () => {
  const src = [
    'See [a](../../site/src/content/docs/getting-started/platforms.md#x) and [b](../other/SKILL.md).',
    '[ref]: ../../site/src/content/docs/getting-started/quickstart.md',
    '[t](../../site/src/content/docs/getting-started/quickstart.md "Quick")',
    '```',
    '[c](../../site/src/content/docs/getting-started/platforms.md)',
    '```',
    '',
  ].join('\r\n');
  const r = rewriteDocsLinks(src, 'skills/x/SKILL.md', ROOT);
  assert.equal(r.rewritten.length, 3);
  assert.deepEqual(r.errors, []);
  assert.ok(r.text.includes(`[a](${SITE}/getting-started/platforms/#x)`));
  assert.ok(r.text.includes('[b](../other/SKILL.md)'));
  assert.ok(r.text.includes(`[ref]: ${SITE}/getting-started/quickstart/\r\n`));
  assert.ok(r.text.includes(`[t](${SITE}/getting-started/quickstart/ "Quick")`));
  assert.ok(r.text.includes('[c](../../site/src/content/docs/getting-started/platforms.md)'));
  assert.equal(r.text.replace(/\r\n/g, '').includes('\n'), false);
});

test('staged skills, docs and README: no relative docs link survives, every URL has a page', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-links-'));
  try {
    cpSync(join(ROOT, 'skills'), join(dir, 'skills'), { recursive: true });
    cpSync(join(ROOT, 'docs'), join(dir, 'docs'), { recursive: true });
    rmSync(join(dir, 'docs', 'internal'), { recursive: true, force: true });
    cpSync(join(ROOT, 'README.md'), join(dir, 'README.md'));
    const before = readFileSync(join(ROOT, 'skills', 'deliver-prd', 'HISTORY.md'), 'utf8');
    const r = rewriteTree(dir, ROOT);
    assert.deepEqual(r.errors, []);
    assert.ok(r.rewritten.length > 0, 'expected at least one link to rewrite');
    const c = checkTree(dir, ROOT);
    assert.deepEqual(c.remaining, []);
    assert.deepEqual(c.badUrls, []);
    assert.ok(c.urls >= r.rewritten.length);
    // The source tree is untouched.
    assert.equal(readFileSync(join(ROOT, 'skills', 'deliver-prd', 'HISTORY.md'), 'utf8'), before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('checkTree flags a surviving relative link and a URL with no page', () => {
  const dir = mkdtempSync(join(tmpdir(), 'release-links-'));
  try {
    mkdirSync(join(dir, 'skills'), { recursive: true });
    writeFileSync(
      join(dir, 'skills', 'x.md'),
      `[a](../site/src/content/docs/concepts/foo.md)\n[b](${SITE}/concepts/not-a-page/)\n`,
    );
    const c = checkTree(dir, ROOT);
    assert.equal(c.remaining.length, 1);
    assert.equal(c.badUrls.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
