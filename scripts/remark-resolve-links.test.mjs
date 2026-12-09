// remark-resolve-links.test.mjs - unit tests for the build-time link resolver.
// Targets are hand-authored, tracked pages, so the tests need no gen-site run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import remarkResolveLinks from './remark-resolve-links.mjs';

const CONTENT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'site', 'src', 'content', 'docs');
const BASE = '/pm-skills';

function resolveOne(fileRel, url) {
  const tree = { type: 'root', children: [{ type: 'link', url, children: [] }] };
  remarkResolveLinks({ base: BASE })(tree, { path: resolve(CONTENT_ROOT, fileRel) });
  return tree.children[0].url;
}

test('a relative link on a content-root page resolves to the site page', () => {
  // Regression: an empty file directory once made the joined path host-absolute,
  // so homepage links fell through to a GitHub tree URL with a double slash.
  assert.equal(resolveOne('index.mdx', 'guides/pm-skill-lifecycle.md'), `${BASE}/guides/pm-skill-lifecycle/`);
});

test('a relative link on a nested page resolves to the site page', () => {
  assert.equal(resolveOne('concepts/hooks.md', '../guides/pm-skill-lifecycle.md'), `${BASE}/guides/pm-skill-lifecycle/`);
});

test('an anchor survives resolution', () => {
  assert.equal(resolveOne('index.mdx', 'guides/pm-skill-lifecycle.md#top'), `${BASE}/guides/pm-skill-lifecycle/#top`);
});

test('external and anchor-only links are left alone', () => {
  assert.equal(resolveOne('index.mdx', 'https://example.com/x'), 'https://example.com/x');
  assert.equal(resolveOne('index.mdx', '#section'), '#section');
});
