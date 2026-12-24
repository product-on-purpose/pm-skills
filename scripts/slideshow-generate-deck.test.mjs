// Tests for skills/utility-slideshow-creator/scripts/generate-deck.mjs.
// They live here because `npm test` only collects scripts/ and hooks/, and so that the
// skill ships its script without test files.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { THEME, TYPES, buildDeck, contrast, fileNameFor, textOn, validate } from '../skills/utility-slideshow-creator/scripts/generate-deck.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'skills', 'utility-slideshow-creator');
const temp = mkdtempSync(join(tmpdir(), 'deck-test-'));
after(() => rmSync(temp, { recursive: true, force: true }));

/** Read a zip through its central directory, the way PowerPoint does. */
function unzip(buf) {
  const end = buf.length - 22;
  assert.equal(buf.readUInt32LE(end), 0x06054b50, 'end-of-archive record');
  const files = {};
  let at = buf.readUInt32LE(end + 16);
  for (let i = 0; i < buf.readUInt16LE(end + 10); i += 1) {
    assert.equal(buf.readUInt32LE(at), 0x02014b50, 'central directory record');
    const size = buf.readUInt32LE(at + 20);
    const n = buf.readUInt16LE(at + 28);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + n);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    files[name] = inflateRawSync(buf.subarray(start, start + size)).toString('utf8');
    at += 46 + n + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
  }
  return files;
}

/** Every tag closes in order, and no stray & or < is left in the text. */
function assertWellFormed(xml, name) {
  const stack = [];
  const rest = xml.replace(/<\?xml[^>]*\?>/, '').replace(/<(\/?)([\w:]+)((?:\s+[\w:]+="[^"<]*")*)\s*(\/?)>/g, (_, close, tag, attrs, self) => {
    if (close) assert.equal(stack.pop(), tag, `${name}: </${tag}>`);
    else if (!self) stack.push(tag);
    return '';
  });
  assert.deepEqual(stack, [], `${name}: unclosed tags`);
  assert.ok(!rest.includes('<'), `${name}: stray <`);
  assert.ok(!/&(?!(amp|lt|gt|quot|#\d+);)/.test(xml), `${name}: stray &`);
}

const word = 'Migrating enterprise customers to consolidated billing requires coordination ';
const fill = (n) => word.repeat(9).slice(0, n).replace(/\s$/, 'x');
const value = (s) => ({
  text: () => fill(s.max),
  list: () => Array.from({ length: s.most }, () => fill(s.max)),
  items: () => Array.from({ length: s.most }, () => slots(s.fields)),
  rows: () => Array.from({ length: s.most }, () => Array.from({ length: 8 }, () => fill(s.max))),
  color: () => undefined,
}[s.kind]());
const slots = (f) => Object.fromEntries(Object.entries(f).map(([k, s]) => [k, value(s)]).filter(([, v]) => v !== undefined));
const everySlide = () => Object.entries(TYPES).flatMap(([type, t]) => (t.fixed ? [t.variant] : ['dark', 'light']).map((variant) => ({ type, variant, ...slots(t.slots), notes: `About ${type}` })));

const jsonBlock = (file) => JSON.parse(readFileSync(file, 'utf8').match(/```json\r?\n([\s\S]*?)```/)[1]);
const run = (args, cwd = temp, script = join(SKILL, 'scripts', 'generate-deck.mjs')) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

test('every slide type builds in every variant at the maximum lengths', () => {
  const slides = everySlide();
  assert.equal(slides.length, 33);
  const spec = { title: 'All types', slides };
  assert.deepEqual(validate(spec), { errors: [], warnings: [] });
  const files = unzip(buildDeck(spec));
  for (const [name, xml] of Object.entries(files)) assertWellFormed(xml, name);
  assert.equal(Object.keys(files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, 33);
  assert.ok(!/undefined|NaN|\[object/.test(Object.values(files).join('')));
  // Every shape stays on the 10 x 5.625 inch slide.
  for (const [name, xml] of Object.entries(files).filter(([n]) => n.startsWith('ppt/slides/slide'))) {
    for (const m of xml.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(-?\d+)" cy="(-?\d+)"\/>/g)) {
      const [x, y, w, h] = m.slice(1).map(Number);
      assert.ok(x >= 0 && y >= 0 && w >= 0 && h >= 0 && x + w <= 9144000 + 2 && y + h <= 5143500 + 2, `${name}: ${m[0]}`);
    }
  }
});

test('text that cannot fit its box is reported, whichever slot holds it', () => {
  const many = (n) => Array(n).fill('Line').join('\n');
  const warnings = (slide) => {
    const found = [];
    const spec = { title: 'T', slides: [slide] };
    assert.deepEqual(validate(spec).errors, []);
    buildDeck(spec, { onWarn: (m) => found.push(m) });
    return found.join('\n');
  };
  // All of these are within the documented character limits, except the footer, which has none.
  for (const slide of [
    { type: 'content', title: 'T', body: many(30) },
    { type: 'bullets', title: 'T', bullets: Array(6).fill(many(6)) },
    { type: 'quote', quote: many(20) },
    { type: 'three_card', cards: Array(3).fill({ title: 'T', bullets: Array(5).fill(many(8)) }) },
    { type: 'four_grid', cards: Array(4).fill({ title: 'T', body: many(20) }) },
    { type: 'timeline', title: 'T', milestones: [{ label: 'JAN', description: many(16) + '\n'.repeat(10) }] },
    { type: 'highlight', title: 'T', highlight: many(20) },
    { type: 'highlight', title: 'T', highlight: 'Short', context: many(30) },
    { type: 'title_dark', title: many(10) },
    { type: 'content', title: 'T', body: 'ok', footer: 'Confidential internal '.repeat(20) },
  ]) assert.match(warnings(slide), /does not fit and will spill/, JSON.stringify(slide).slice(0, 80));
  assert.equal(warnings({ type: 'content', title: 'T', body: 'This one is fine.' }), '');
  // The documented maximum lengths fit, so they must not trigger this warning.
  for (const slide of everySlide()) assert.doesNotMatch(warnings(slide), /spill/, slide.type);
});

test('every part is declared and every relationship points at a part', () => {
  const files = unzip(buildDeck({ title: 'T', slides: everySlide() }));
  const declared = [...files['[Content_Types].xml'].matchAll(/PartName="\/([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(declared, Object.keys(files).filter((n) => !n.endsWith('.rels') && n !== '[Content_Types].xml').sort());
  for (const [name, xml] of Object.entries(files).filter(([n]) => n.endsWith('.rels'))) {
    const base = name.replace(/_rels\/[^/]+$/, '');
    for (const m of xml.matchAll(/Target="([^"]+)"/g)) {
      const target = new URL(m[1], `http://x/${base}`).pathname.slice(1);
      assert.ok(files[target], `${name} points at missing ${target}`);
    }
  }
});

test('the shipped example and sample decks build', () => {
  const sampleDir = join(ROOT, 'library', 'skill-output-samples', 'utility-slideshow-creator');
  const sources = [join(SKILL, 'references', 'EXAMPLE.md'), ...readdirSync(sampleDir).filter((f) => f.startsWith('sample_')).map((f) => join(sampleDir, f))];
  assert.ok(sources.length >= 2);
  for (const file of sources) {
    const spec = jsonBlock(file);
    assert.deepEqual(validate(spec).errors, [], file);
    assert.ok(buildDeck(spec).length > 1000);
  }
});

test('the documented types, default variants and limits match the generator', () => {
  const doc = readFileSync(join(SKILL, 'references', 'slide-types.md'), 'utf8').replace(/\r\n/g, '\n');
  const sections = doc.split(/^### \d+\. /m).slice(1);
  assert.deepEqual(sections.map((s) => s.split('\n')[0].trim()), Object.keys(TYPES));
  for (const section of sections) {
    const type = section.split('\n')[0].trim();
    const t = TYPES[type];
    const variant = t.fixed ? `Variant: ${t.variant} only` : `Variant: "${t.variant}" (default)`;
    assert.ok(section.includes(variant), `${type}: ${variant}`);
    const seen = new Set();
    for (const [, name, , max, required] of section.matchAll(/^\| ([\w[\].]+) \| ([\w[\]]+) \| ([^|]+) \| (yes|no) \|/gm)) {
      if (name === 'variant') continue;
      const [outer, inner] = name.split('[].');
      const slot = inner ? t.slots[outer]?.fields[inner] : t.slots[outer];
      assert.ok(slot, `${type}.${name} is documented but not in the generator`);
      seen.add(name);
      assert.equal(slot.required, required === 'yes', `${type}.${name} required`);
      const limit = max.match(/~(\d+)/);
      if (limit) assert.equal(slot.max, Number(limit[1]), `${type}.${name} limit`);
    }
    const known = Object.entries(t.slots).flatMap(([k, s]) => [k, ...Object.keys(s.fields || {}).map((f) => `${k}[].${f}`)]);
    assert.deepEqual([...seen].sort(), known.sort(), `${type}: documented slots`);
  }
});

test('the documented theme colors match the generator', () => {
  const doc = readFileSync(join(SKILL, 'references', 'platform-rules.md'), 'utf8');
  const documented = Object.fromEntries([...doc.matchAll(/^\| `(\w+)` \| ([0-9A-F]{6}) \|/gm)].map((m) => [m[1], m[2]]));
  assert.deepEqual(documented, THEME);
});

test('the skill names only scripts that it ships', () => {
  for (const file of ['SKILL.md', 'references/platform-rules.md', 'references/slide-types.md', 'references/TEMPLATE.md', 'references/EXAMPLE.md', 'references/decision-logic.md']) {
    for (const [, path] of readFileSync(join(SKILL, file), 'utf8').matchAll(/(scripts\/[\w.-]+\.\w+)/g)) {
      assert.ok(existsSync(join(SKILL, path)), `${file} names missing ${path}`);
    }
  }
});

test('mistakes are reported by slide and field', () => {
  const check = (slide) => validate({ title: 'T', slides: [slide] }).errors.join('\n');
  assert.match(check({ type: 'pie' }), /slide 1 has an unknown type: "pie"/);
  assert.match(check({ type: 'constructor' }), /unknown type/);
  assert.match(check({ type: 'content', title: 'A' }), /content\)\.body is missing/);
  assert.match(check({ type: 'three_card', cards: [{ title: 'A', bullets: ['x'] }] }), /it needs exactly 3/);
  assert.match(check({ type: 'stat', stat: '9%', label: 'x', accentColor: '#2563EB' }), /without "#"/);
  assert.match(check({ type: 'stat', stat: '9%', label: 'x', accentColor: 'toString' }), /theme token/);
  assert.match(check({ type: 'table', title: 'T', headers: ['A', 'B'], rows: [['1']] }), /has 1 cells; the table has 2 headers/);
  assert.match(check({ type: 'bullets', title: 'T', bullets: 'one' }), /must be a list/);
  assert.match(validate({ slides: [] }).errors.join('\n'), /title is missing[\s\S]*at least one slide/);
  assert.match(validate({ title: 'T', slides: [{ type: 'section', title: 'x'.repeat(31), colour: 'red' }] }).warnings.join('\n'), /31 characters[\s\S]*colour is not a known field/);
});

test('special characters survive, and control characters do not break the file', () => {
  const files = unzip(buildDeck({ title: 'R&D <2026>', footerText: '"Internal"', slides: [{ type: 'content', title: 'A & B', body: 'x < y\nemoji \u{1F680} \u65E5\u672C\u0007\uD800', notes: 'Say "hi" & go' }] }));
  for (const [name, xml] of Object.entries(files)) assertWellFormed(xml, name);
  assert.match(files['ppt/slides/slide1.xml'], /A &amp; B[\s\S]*x &lt; y[\s\S]*\u{1F680} \u65E5\u672C</u);
  assert.match(files['ppt/notesSlides/notesSlide1.xml'], /Say &quot;hi&quot; &amp; go/);
});

test('text on every theme color is readable', () => {
  for (const [name, fill_] of Object.entries(THEME)) assert.ok(contrast(textOn(fill_), fill_) >= 3.5, name);
});

test('the output name never leaves the output folder', () => {
  assert.equal(fileNameFor({ title: 'Q3 Product\nUpdate' }), 'q3-product-update.pptx');
  assert.equal(fileNameFor({ title: 'T', outputFileName: '../../etc/x.pptx' }), 'etc-x.pptx');
  assert.equal(fileNameFor({ title: '???' }), 'deck.pptx');
  assert.equal(fileNameFor({ title: 'con' }), 'con-deck.pptx');
});

test('the same spec gives the same bytes, and a closing slide falls back to the deck title', () => {
  const spec = { title: 'Deck name', slides: [{ type: 'closing' }] };
  assert.ok(buildDeck(spec).equals(buildDeck(spec)));
  assert.match(unzip(buildDeck(spec))['ppt/slides/slide1.xml'], /Deck name/);
});

test('the command works from a copied skill folder and another working folder', () => {
  const installed = join(temp, 'installed skill');
  const work = mkdtempSync(join(temp, 'project-'));
  cpSync(SKILL, installed, { recursive: true });
  const script = join(installed, 'scripts', 'generate-deck.mjs');
  writeFileSync(join(work, 'spec.json'), JSON.stringify({ title: 'My deck', slides: [{ type: 'title_dark', title: 'Hello' }] }));
  assert.equal(run(['spec.json', '--check'], work, script).status, 0);
  writeFileSync(join(work, 'tall.json'), JSON.stringify({ title: 'Tall', slides: [{ type: 'content', title: 'T', body: 'Line\n'.repeat(30) }] }));
  const tall = run(['tall.json', '--check'], work, script);
  assert.match(tall.stderr, /will spill out of its box/);
  assert.match(tall.stdout, /1 warning/);
  assert.ok(!existsSync(join(work, 'output-slideshow-creator')), '--check writes nothing');
  const first = run(['spec.json'], work, script);
  assert.equal(first.status, 0, first.stderr);
  assert.ok(existsSync(join(work, 'output-slideshow-creator', 'my-deck.pptx')));
  assert.match(run(['spec.json'], work, script).stderr, /already exists/);
  assert.equal(run(['spec.json', '--force', '--output', 'other'], work, script).status, 0);
  assert.ok(existsSync(join(work, 'other', 'my-deck.pptx')));
});

test('the command works through a linked skill folder', () => {
  // Without a real-path comparison the script does nothing here and still exits 0.
  const linked = join(temp, 'linked skill');
  const work = mkdtempSync(join(temp, 'linked-project-'));
  symlinkSync(SKILL, linked, 'junction');
  writeFileSync(join(work, 'spec.json'), JSON.stringify({ title: 'Linked', slides: [{ type: 'closing' }] }));
  const r = run(['spec.json'], work, join(linked, 'scripts', 'generate-deck.mjs'));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Wrote 1 slides/);
  assert.ok(existsSync(join(work, 'output-slideshow-creator', 'linked.pptx')));
});

test('a bad spec or bad usage writes nothing and exits with an error', () => {
  const work = mkdtempSync(join(temp, 'bad-'));
  writeFileSync(join(work, 'bad.json'), '{ "title": "x", }');
  writeFileSync(join(work, 'empty.json'), '{ "title": "x", "slides": [] }');
  assert.equal(run(['bad.json'], work).status, 1);
  assert.equal(run(['empty.json'], work).status, 1);
  assert.equal(run(['missing.json'], work).status, 2);
  assert.equal(run([], work).status, 2);
  assert.equal(run(['empty.json', '--nope'], work).status, 2);
  assert.deepEqual(readdirSync(work).sort(), ['bad.json', 'empty.json']);
});
