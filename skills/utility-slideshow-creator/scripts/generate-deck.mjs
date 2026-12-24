#!/usr/bin/env node
// generate-deck.mjs - turn a JSON deck specification into a PowerPoint file.
//
// Usage:
//   node generate-deck.mjs <deck-spec.json> [--output <dir>] [--font <name>] [--force]
//   node generate-deck.mjs <deck-spec.json> --check
//
// Needs Node.js 18 or later and nothing else: a .pptx file is a zip of XML parts, and this
// script writes both. It reads the spec file, writes one .pptx file, and never uses the
// network. The slide types, slots and limits are documented in ../references/slide-types.md.
//
// Exit codes: 0 written (or valid with --check), 1 the spec is not valid, 2 wrong usage or a
// file problem.

import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------
export const THEME = {
  primaryDark: '0F172A',
  primary: '1E293B',
  accent: '2563EB',
  secondary: '0891B2',
  tertiary: '7C3AED',
  warm: 'F97316',
  muted: '94A3B8',
};
const LIGHT_BG = 'F1F5F9';
const WHITE = 'FFFFFF';
const BODY_ON_DARK = 'CBD5E1';
const BODY_ON_LIGHT = '334155';
const DIVIDER = '64748B';
const DEFAULT_FONT = 'Arial'; // on almost every computer, so slides look the same everywhere
const READABLE = 10; // warn below this size, in points

const W = 10; // slide size in inches, 16:9
const H = 5.625;
const M = 0.6; // side margin
const CW = W - 2 * M; // content width

// ---------------------------------------------------------------------------
// Slide types: slots, character limits and default variants
// ---------------------------------------------------------------------------
const text = (max, required = true) => ({ kind: 'text', max, required });
const list = (max, count = {}) => ({ kind: 'list', max, required: true, ...count });
const color = () => ({ kind: 'color', required: false });
const items = (fields, count) => ({ kind: 'items', fields, required: true, ...count });

export const TYPES = {
  title_dark: { variant: 'dark', fixed: true, slots: { title: text(50), subtitle: text(80, false) } },
  title_light: { variant: 'light', fixed: true, slots: { title: text(50), subtitle: text(80, false) } },
  section: { variant: 'dark', slots: { title: text(30) } },
  content: { variant: 'light', slots: { title: text(60), body: text(400) } },
  bullets: { variant: 'light', slots: { title: text(60), bullets: list(120, { min: 1, most: 6 }) } },
  two_col: {
    variant: 'light',
    slots: { title: text(60), leftTitle: text(25), leftItems: list(80, { min: 1, most: 6 }), rightTitle: text(25), rightItems: list(80, { min: 1, most: 6 }) },
  },
  stat: { variant: 'light', slots: { stat: text(8), label: text(60), accentColor: color() } },
  dual_stat: {
    variant: 'dark',
    slots: { title: text(50, false), leftStat: text(8), leftLabel: text(60), leftColor: color(), rightStat: text(8), rightLabel: text(60), rightColor: color() },
  },
  quote: { variant: 'dark', slots: { quote: text(200), attribution: text(60, false) } },
  three_card: { variant: 'dark', slots: { title: text(50, false), cards: items({ title: text(25), bullets: list(50, { min: 1, most: 5 }), color: color() }, { min: 3, most: 3 }) } },
  four_grid: { variant: 'dark', slots: { title: text(50, false), cards: items({ title: text(25), body: text(120), color: color() }, { min: 4, most: 4 }) } },
  timeline: { variant: 'light', slots: { title: text(50), milestones: items({ label: text(10), description: text(80) }, { min: 1, most: 6 }) } },
  process_flow: { variant: 'light', slots: { title: text(50), steps: items({ label: text(15), description: text(80) }, { min: 1, most: 5 }) } },
  agenda: { variant: 'light', slots: { title: text(30, false), intro: text(200, false), items: items({ time: text(10), topic: text(30) }, { min: 1, most: 7 }) } },
  highlight: { variant: 'light', slots: { title: text(50), highlight: text(150), context: text(300, false), accentColor: color() } },
  table: { variant: 'light', slots: { title: text(50), headers: list(20, { min: 1, most: 8 }), rows: { kind: 'rows', max: 20, required: true, min: 1, most: 12 } } },
  icon_rows: { variant: 'light', slots: { title: text(50), items: items({ label: text(25), description: text(100), color: color() }, { min: 1, most: 4 }) } },
  closing: { variant: 'dark', fixed: true, slots: { tagline: text(50, false), url: text(80, false) } },
};
const COMMON = ['type', 'variant', 'notes', 'footer', 'slideNum'];

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
const isHex = (v) => /^[0-9A-Fa-f]{6}$/.test(v);
const isColor = (v) => typeof v === 'string' && (Object.hasOwn(THEME, v) || isHex(v));

function checkText(v, slot, at, out) {
  if (typeof v !== 'string') out.errors.push(`${at} must be text`);
  else if (slot.required && v.trim() === '') out.errors.push(`${at} is empty`);
  else if (v.length > slot.max) out.warnings.push(`${at} has ${v.length} characters; the limit is about ${slot.max}`);
}

function checkCount(v, slot, at, out) {
  if (!Array.isArray(v)) {
    out.errors.push(`${at} must be a list`);
    return false;
  }
  if (v.length < slot.min || v.length > slot.most) {
    const want = slot.min === slot.most ? `exactly ${slot.min}` : `${slot.min} to ${slot.most}`;
    out.errors.push(`${at} has ${v.length} items; it needs ${want}`);
  }
  return true;
}

function checkSlots(obj, slots, at, out, extra = []) {
  for (const [name, slot] of Object.entries(slots)) {
    const v = obj[name];
    const here = `${at}.${name}`;
    if (v === undefined || v === null) {
      if (slot.required) out.errors.push(`${here} is missing`);
    } else if (slot.kind === 'text') checkText(v, slot, here, out);
    else if (slot.kind === 'color') {
      if (!isColor(v)) out.errors.push(`${here} must be a theme token (${Object.keys(THEME).join(', ')}) or six hex digits without "#"`);
    } else if (slot.kind === 'list') {
      if (checkCount(v, slot, here, out)) v.forEach((x, i) => checkText(x, slot, `${here}[${i}]`, out));
    } else if (slot.kind === 'items') {
      if (checkCount(v, slot, here, out)) {
        v.forEach((x, i) => {
          if (!x || typeof x !== 'object' || Array.isArray(x)) out.errors.push(`${here}[${i}] must be an object`);
          else checkSlots(x, slot.fields, `${here}[${i}]`, out);
        });
      }
    } else if (slot.kind === 'rows' && checkCount(v, slot, here, out)) {
      v.forEach((row, r) => {
        if (!Array.isArray(row)) out.errors.push(`${here}[${r}] must be a list`);
        else {
          if (Array.isArray(obj.headers) && row.length !== obj.headers.length) {
            out.errors.push(`${here}[${r}] has ${row.length} cells; the table has ${obj.headers.length} headers`);
          }
          row.forEach((c, i) => checkText(c, { max: slot.max, required: false }, `${here}[${r}][${i}]`, out));
        }
      });
    }
  }
  for (const k of Object.keys(obj)) {
    if (!Object.hasOwn(slots, k) && !extra.includes(k)) out.warnings.push(`${at}.${k} is not a known field and was ignored`);
  }
}

/** Check a spec. Errors stop the build; warnings do not. */
export function validate(spec) {
  const out = { errors: [], warnings: [] };
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    out.errors.push('the spec must be a JSON object');
    return out;
  }
  if (typeof spec.title !== 'string' || !spec.title.trim()) out.errors.push('title is missing');
  for (const k of ['author', 'footerText', 'outputFileName']) {
    if (spec[k] !== undefined && typeof spec[k] !== 'string') out.errors.push(`${k} must be text`);
  }
  if (!Array.isArray(spec.slides) || spec.slides.length === 0) {
    out.errors.push('slides must be a list with at least one slide');
    return out;
  }
  spec.slides.forEach((s, i) => {
    const at = `slide ${i + 1}`;
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      out.errors.push(`${at} must be an object`);
      return;
    }
    if (typeof s.type !== 'string' || !Object.hasOwn(TYPES, s.type)) {
      out.errors.push(`${at} has an unknown type: ${JSON.stringify(s.type)}`);
      return;
    }
    const t = TYPES[s.type];
    if (s.variant !== undefined) {
      if (s.variant !== 'dark' && s.variant !== 'light') out.errors.push(`${at}.variant must be "dark" or "light"`);
      else if (t.fixed && s.variant !== t.variant) out.warnings.push(`${at}: ${s.type} is always ${t.variant}`);
    }
    for (const k of ['notes', 'footer']) if (s[k] !== undefined && typeof s[k] !== 'string') out.errors.push(`${at}.${k} must be text`);
    if (s.slideNum !== undefined && !['string', 'number'].includes(typeof s.slideNum)) out.errors.push(`${at}.slideNum must be text`);
    checkSlots(s, t.slots, `${at} (${s.type})`, out, COMMON);
  });
  return out;
}

// ---------------------------------------------------------------------------
// Drawing helpers. Positions are in inches, font sizes in points.
// ---------------------------------------------------------------------------
const emu = (inches) => Math.round(inches * 914400);
// Drop characters XML 1.0 does not allow, then escape the rest.
const esc = (s) => String(s)
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hex = (v, fallback) => {
  const c = v ?? fallback;
  return (Object.hasOwn(THEME, c) ? THEME[c] : c).toUpperCase();
};

function luminance(h) {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** White or near-black, whichever reads better on the given fill. White wins when it is good enough. */
export function textOn(fill) {
  if (contrast(WHITE, fill) >= 3.5) return WHITE;
  return contrast(WHITE, fill) >= contrast(THEME.primaryDark, fill) ? WHITE : THEME.primaryDark;
}

// Width estimate in ems. Wide scripts such as Chinese take a full em per character.
const EM = 0.6;
const charWidth = (ch) => (/[\u1100-\u11FF\u2E80-\uD7FF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]|[\u{1F300}-\u{1FAFF}\u{20000}-\u{3FFFF}]/u.test(ch) ? 1.05 : /[MWmw@%]/.test(ch) ? 1 : /[A-Z0-9$\u20AC\u00A3]/.test(ch) ? 0.74 : EM);
const widthOf = (s) => [...s].reduce((n, ch) => n + charWidth(ch), 0);

/** Lines one paragraph needs at this size, wrapping at spaces the way PowerPoint does. */
function linesFor(s, size, w) {
  const room = (w * 72) / size;
  let lines = 0;
  for (const part of String(s).split('\n')) {
    let used = 0;
    lines += 1;
    for (const word of part.split(/\s+/)) {
      const ww = widthOf(word);
      if (used && used + EM / 2 + ww > room) {
        lines += 1;
        used = 0;
      }
      if (ww > room) {
        lines += Math.ceil(ww / room) - 1; // a word longer than the line is broken
        used = ww % room;
      } else used += (used ? EM / 2 : 0) + ww;
    }
  }
  return lines;
}

/** Height in inches that the paragraphs need at this size. */
function heightOf(paras, w, size, gap = 0) {
  const lines = paras.reduce((n, p) => n + linesFor(p, size, w), 0);
  return (lines * size * 1.25 + gap * (paras.length - 1)) / 72;
}

/** The largest size from max down to min at which all paragraphs fit the box. */
export function fit(paras, w, h, max, min, { gap = 0, whole = false } = {}) {
  const list_ = Array.isArray(paras) ? paras : [paras];
  for (let size = max; size > min; size -= 1) {
    const wordsFit = !whole || list_.every((p) => String(p).split(/\s+/).every((x) => (widthOf(x) * size) / 72 <= w));
    if (heightOf(list_, w, size, gap) <= h && wordsFit) return size;
  }
  return min;
}

class Canvas {
  constructor(dark) {
    this.dark = dark;
    this.xml = [];
    this.id = 1;
    this.fg = dark ? WHITE : THEME.primaryDark;
    this.body = dark ? BODY_ON_DARK : BODY_ON_LIGHT;
    this.quiet = dark ? THEME.muted : DIVIDER;
    this.hasTitle = false;
    this.smallest = Infinity;
    this.spills = []; // text that is too tall for its box even at the size it got
  }

  xfrm(x, y, w, h, tag = 'a') {
    return `<${tag}:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></${tag}:xfrm>`;
  }

  shape(x, y, w, h, fill, geom = 'rect') {
    this.id += 1;
    const adj = geom === 'roundRect' ? '<a:avLst><a:gd name="adj" fmla="val 5000"/></a:avLst>' : '<a:avLst/>';
    this.xml.push(`<p:sp><p:nvSpPr><p:cNvPr id="${this.id}" name="Shape ${this.id}"/><p:cNvSpPr/><p:nvPr userDrawn="1"/></p:nvSpPr><p:spPr>${this.xfrm(x, y, w, h)}<a:prstGeom prst="${geom}">${adj}</a:prstGeom><a:solidFill><a:srgbClr val="${fill}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`);
  }

  /** paras: a string (newlines split it) or a list of strings. */
  text(paras, x, y, w, h, o) {
    this.id += 1;
    if (!o.small) this.smallest = Math.min(this.smallest, o.size);
    const c = o.color || this.body;
    const rows = (Array.isArray(paras) ? paras : [paras]);
    const rpr = (tag) => `<a:${tag} lang="en-US" sz="${o.size * 100}"${o.bold ? ' b="1"' : ''}${o.italic ? ' i="1"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${c}"/></a:solidFill><a:latin typeface="+mn-lt"/></a:${tag}>`;
    const indent = o.bullet ? emu(Math.min(0.3, (o.size * 1.1) / 72)) : 0;
    if (heightOf(rows, w - (o.bullet ? 0.3 : 0), o.size, o.gap) > h + 0.03) this.spills.push(String(rows[0]));
    const body = rows.map((p, i) => {
      const space = i && o.gap ? `<a:spcBef><a:spcPts val="${o.gap * 100}"/></a:spcBef>` : '<a:spcBef><a:spcPts val="0"/></a:spcBef>';
      const bullet = o.bullet
        ? `<a:buClr><a:srgbClr val="${o.bulletColor || c}"/></a:buClr><a:buFont typeface="Arial"/><a:buChar char="&#8226;"/>`
        : '<a:buNone/>';
      const runs = String(p).split('\n').map((s) => `<a:r>${rpr('rPr')}<a:t>${esc(s)}</a:t></a:r>`).join('<a:br/>');
      return `<a:p><a:pPr marL="${indent}" indent="${-indent}" algn="${o.align || 'l'}">${space}${bullet}</a:pPr>${runs}</a:p>`;
    }).join('');
    const isTitle = o.title && !this.hasTitle;
    if (isTitle) this.hasTitle = true;
    const nv = isTitle
      ? `<p:cNvPr id="${this.id}" name="Title ${this.id}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr>`
      : `<p:cNvPr id="${this.id}" name="Text ${this.id}"/><p:cNvSpPr txBox="1"/><p:nvPr/>`;
    this.xml.push(`<p:sp><p:nvSpPr>${nv}</p:nvSpPr><p:spPr>${this.xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${o.anchor || 't'}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${body}</p:txBody></p:sp>`);
  }

  /** Text sized to its box. */
  fitted(paras, x, y, w, h, max, min, o = {}) {
    const inner = o.bullet ? w - 0.3 : w;
    this.text(paras, x, y, w, h, { ...o, size: fit(paras, inner, h, max, min, { gap: o.gap, whole: o.whole }) });
  }

  heading(title) {
    this.fitted(title, M, 0.4, CW, 0.75, 28, 16, { color: this.fg, bold: true, anchor: 'ctr', title: true });
    this.shape(M, 1.2, 0.6, 0.05, THEME.accent);
  }

  table(x, y, w, rowH, headers, rows, size) {
    this.id += 1;
    this.smallest = Math.min(this.smallest, size);
    // A row grows to hold its text, which would push the table off the slide.
    const tall = [headers, ...rows].flat().find((s) => heightOf([String(s).replace(/\n/g, ' ')], w / headers.length - 0.18, size) > rowH);
    if (tall !== undefined) this.spills.push(String(tall));
    const colW = Math.floor(emu(w) / headers.length);
    const line = this.dark ? '475569' : BODY_ON_DARK;
    const edge = (t) => `<a:${t} w="6350"><a:solidFill><a:srgbClr val="${line}"/></a:solidFill></a:${t}>`;
    const cell = (s, fill, c, bold) => `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US" sz="${size * 100}"${bold ? ' b="1"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${c}"/></a:solidFill><a:latin typeface="+mn-lt"/></a:rPr><a:t>${esc(String(s).replace(/\n/g, ' '))}</a:t></a:r></a:p></a:txBody><a:tcPr marL="73152" marR="73152" marT="18288" marB="18288" anchor="ctr">${edge('lnL')}${edge('lnR')}${edge('lnT')}${edge('lnB')}<a:solidFill><a:srgbClr val="${fill}"/></a:solidFill></a:tcPr></a:tc>`;
    const row = (cells, fill, c, bold) => `<a:tr h="${emu(rowH)}">${cells.map((s) => cell(s, fill, c, bold)).join('')}</a:tr>`;
    const stripe = this.dark ? ['273449', THEME.primary] : [WHITE, 'E2E8F0'];
    this.xml.push(`<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="${this.id}" name="Table ${this.id}"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>${this.xfrm(x, y, w, rowH * (rows.length + 1), 'p')}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1" bandRow="1"/><a:tblGrid>${headers.map(() => `<a:gridCol w="${colW}"/>`).join('')}</a:tblGrid>${row(headers, THEME.accent, WHITE, true)}${rows.map((r, i) => row(r, stripe[i % 2], this.body, false)).join('')}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`);
  }
}

// ---------------------------------------------------------------------------
// One drawing function per slide type
// ---------------------------------------------------------------------------
function opening(c, s) {
  const size = fit(s.title, CW, 1.9, 44, 24);
  const h = Math.min(1.9, heightOf([s.title], CW, size));
  const top = 2.35 - h / 2;
  c.shape(M, top - 0.25, 0.9, 0.07, THEME.accent);
  c.text(s.title, M, top, CW, h, { size, color: c.fg, bold: true, title: true });
  if (s.subtitle) c.fitted(s.subtitle, M, top + h + 0.2, CW, 0.9, 20, 12, { color: c.quiet });
}

function statCard(c, x, y, w, h, value, label, fill) {
  const ink = textOn(fill);
  c.shape(x, y, w, h, fill, 'roundRect');
  c.fitted(value, x + 0.2, y + 0.25, w - 0.4, h * 0.5, 80, 24, { color: ink, bold: true, align: 'ctr', anchor: 'ctr', whole: true });
  c.fitted(label, x + 0.3, y + h * 0.6, w - 0.6, h * 0.34, 20, 11, { color: ink, align: 'ctr' });
}

const DRAW = {
  title_dark: opening,
  title_light: opening,
  section(c, s) {
    if (c.dark) c.shape(7.2, 0, W - 7.2, H, THEME.accent);
    else c.shape(0, 0, 0.25, H, THEME.accent);
    c.fitted(s.title, M, 1.4, 6.2, 2.8, 42, 20, { color: c.fg, bold: true, anchor: 'ctr', title: true, whole: true });
  },
  content(c, s) {
    c.heading(s.title);
    c.fitted(s.body, M, 1.5, CW, 3.45, 20, 11, { gap: 6 });
  },
  bullets(c, s) {
    c.heading(s.title);
    c.fitted(s.bullets, M, 1.5, CW, 3.45, 20, 11, { bullet: true, bulletColor: THEME.accent, gap: 8 });
  },
  two_col(c, s) {
    c.heading(s.title);
    const w = 4.1;
    const head = Math.min(fit(s.leftTitle, w, 0.4, 18, 11), fit(s.rightTitle, w, 0.4, 18, 11));
    const body = Math.min(...[s.leftItems, s.rightItems].map((l) => fit(l, w - 0.3, 2.95, 16, 9, { gap: 6 })));
    [[M, s.leftTitle, s.leftItems], [W - M - w, s.rightTitle, s.rightItems]].forEach(([x, t, l]) => {
      c.text(t, x, 1.45, w, 0.4, { size: head, bold: true, color: c.fg, anchor: 'ctr' });
      c.text(l, x, 2, w, 2.95, { size: body, bullet: true, bulletColor: THEME.accent, gap: 6 });
    });
    c.shape(W / 2 - 0.01, 1.5, 0.02, 3.4, DIVIDER);
  },
  stat(c, s) {
    statCard(c, 2, 0.85, 6, 3.9, s.stat, s.label, hex(s.accentColor, 'secondary'));
  },
  dual_stat(c, s) {
    if (s.title) c.heading(s.title);
    const y = s.title ? 1.5 : 0.95;
    const h = 4.9 - y;
    statCard(c, M, y, 4.25, h, s.leftStat, s.leftLabel, hex(s.leftColor, 'secondary'));
    statCard(c, W - M - 4.25, y, 4.25, h, s.rightStat, s.rightLabel, hex(s.rightColor, 'accent'));
  },
  quote(c, s) {
    c.text('\u201C', M, 0.35, 1.4, 1.65, { size: 96, bold: true, color: THEME.accent });
    c.fitted(s.quote, 1.2, 1.35, 7.6, 2.55, 28, 14, { color: c.fg, italic: true, anchor: 'ctr' });
    if (s.attribution) {
      c.shape(1.2, 4.12, 0.6, 0.04, THEME.accent);
      c.fitted(s.attribution, 1.2, 4.28, 7.6, 0.6, 16, 10, { color: c.quiet });
    }
  },
  three_card(c, s) {
    if (s.title) c.heading(s.title);
    const y = s.title ? 1.5 : 0.75;
    const h = 4.95 - y;
    const w = 2.8;
    const head = Math.min(...s.cards.map((k) => fit(k.title, w - 0.4, 0.62, 18, 10, { whole: true })));
    const body = Math.min(...s.cards.map((k) => fit(k.bullets, w - 0.7, h - 1.05, 15, 8, { gap: 5 })));
    s.cards.forEach((k, i) => {
      const x = M + i * (w + 0.2);
      const fill = hex(k.color, ['secondary', 'accent', 'tertiary'][i]);
      const ink = textOn(fill);
      c.shape(x, y, w, h, fill, 'roundRect');
      c.text(k.title, x + 0.2, y + 0.15, w - 0.4, 0.62, { size: head, bold: true, color: ink, anchor: 'ctr' });
      c.text(k.bullets, x + 0.2, y + 0.9, w - 0.4, h - 1.05, { size: body, bullet: true, color: ink, gap: 5 });
    });
  },
  four_grid(c, s) {
    if (s.title) c.heading(s.title);
    const y0 = s.title ? 1.45 : 0.7;
    const h = (4.95 - y0 - 0.2) / 2;
    const w = 4.3;
    const head = Math.min(...s.cards.map((k) => fit(k.title, w - 0.4, 0.35, 17, 10)));
    const body = Math.min(...s.cards.map((k) => fit(k.body, w - 0.4, h - 0.7, 14, 8)));
    s.cards.forEach((k, i) => {
      const x = M + (i % 2) * (w + 0.2);
      const y = y0 + Math.floor(i / 2) * (h + 0.2);
      const fill = hex(k.color, ['accent', 'secondary', 'tertiary', 'warm'][i]);
      const ink = textOn(fill);
      c.shape(x, y, w, h, fill, 'roundRect');
      c.text(k.title, x + 0.2, y + 0.12, w - 0.4, 0.35, { size: head, bold: true, color: ink, anchor: 'ctr' });
      c.text(k.body, x + 0.2, y + 0.55, w - 0.4, h - 0.7, { size: body, color: ink });
    });
  },
  timeline(c, s) {
    c.heading(s.title);
    columns(c, s.milestones, (x, w) => c.shape(x + w / 2 - 0.11, 2.39, 0.22, 0.22, THEME.accent, 'ellipse'), 2.5, 1.65, 2.85);
  },
  process_flow(c, s) {
    c.heading(s.title);
    columns(c, s.steps, (x, w, i) => {
      c.shape(x + w / 2 - 0.35, 1.6, 0.7, 0.7, THEME.accent, 'ellipse');
      c.text(String(i + 1), x + w / 2 - 0.35, 1.6, 0.7, 0.7, { size: 22, bold: true, color: WHITE, align: 'ctr', anchor: 'ctr' });
    }, 1.95, 2.45, 3.1);
  },
  agenda(c, s) {
    c.shape(4.6, 0, W - 4.6, H, c.dark ? THEME.primaryDark : WHITE);
    c.fitted(s.title || 'Agenda', M, 0.6, 3.6, 1.1, 32, 16, { color: c.fg, bold: true, title: true, anchor: 'ctr', whole: true });
    c.shape(M, 1.8, 0.6, 0.05, THEME.accent);
    if (s.intro) c.fitted(s.intro, M, 2.05, 3.6, 2.9, 16, 10);
    const n = s.items.length;
    const step = Math.min(0.8, 4.3 / n);
    const y0 = 0.4 + (4.4 - step * n) / 2;
    const size = Math.min(
      ...s.items.map((k) => fit(k.time, 1.15, step * 0.6, 14, 8, { whole: true })),
      ...s.items.map((k) => fit(k.topic, 2.85, step * 0.9, 16, 9)),
    );
    if (n > 1) c.shape(5.04, y0 + step / 2, 0.02, step * (n - 1), DIVIDER);
    s.items.forEach((k, i) => {
      const y = y0 + i * step;
      c.shape(4.97, y + step / 2 - 0.08, 0.16, 0.16, THEME.accent, 'ellipse');
      c.text(k.time, 5.3, y, 1.15, step, { size, bold: true, color: c.fg, anchor: 'ctr' });
      c.text(k.topic, 6.6, y, 2.85, step, { size, anchor: 'ctr' });
    });
  },
  highlight(c, s) {
    c.heading(s.title);
    const fill = hex(s.accentColor, 'accent');
    const h = s.context ? 1.8 : 3.2;
    c.shape(M, 1.5, CW, h, fill, 'roundRect');
    c.fitted(s.highlight, M + 0.35, 1.62, CW - 0.7, h - 0.24, 26, 14, { color: textOn(fill), bold: true, anchor: 'ctr', align: 'ctr' });
    if (s.context) c.fitted(s.context, M, 3.55, CW, 1.4, 16, 10);
  },
  table(c, s) {
    c.heading(s.title);
    const rowH = Math.min(0.5, 3.45 / (s.rows.length + 1));
    const colW = CW / s.headers.length - 0.18;
    const cells = [s.headers, ...s.rows].flat().map(String);
    const size = Math.min(...cells.map((t) => fit(t, colW, rowH - 0.04, 14, 6, { whole: true })));
    c.table(M, 1.5, CW, rowH, s.headers, s.rows, size);
  },
  icon_rows(c, s) {
    c.heading(s.title);
    const step = 3.45 / Math.max(3, s.items.length);
    const size = Math.min(...s.items.map((k) => fit(k.description, 7.9, step - 0.45, 15, 9)));
    s.items.forEach((k, i) => {
      const y = 1.5 + i * step;
      c.shape(M, y + 0.06, 0.5, 0.5, hex(k.color, ['accent', 'secondary', 'tertiary', 'warm'][i]), 'ellipse');
      c.fitted(k.label, 1.4, y, 7.9, 0.34, 17, 11, { color: c.fg, bold: true, anchor: 'ctr' });
      c.text(k.description, 1.4, y + 0.36, 7.9, step - 0.45, { size });
    });
  },
  closing(c, s, spec) {
    c.shape(W / 2 - 0.45, 1.75, 0.9, 0.07, THEME.accent);
    c.fitted(s.tagline || spec.title, 1, 2, 8, 1.35, 32, 18, { color: c.fg, bold: true, align: 'ctr', anchor: 'ctr', title: true });
    if (s.url) c.fitted(s.url, 1, 3.5, 8, 0.5, 16, 9, { color: c.quiet, align: 'ctr', whole: true });
  },
};

// Shared by timeline and process_flow: equal columns joined by a line.
function columns(c, entries, marker, lineY, labelY, descY) {
  const n = entries.length;
  const w = CW / n;
  if (n > 1) c.shape(M + w / 2, lineY - 0.015, CW - w, 0.03, DIVIDER);
  const inner = Math.min(w - 0.2, 3.2);
  const head = Math.min(...entries.map((k) => fit(k.label, inner, 0.55, 17, 9, { whole: true })));
  const body = Math.min(...entries.map((k) => fit(k.description, inner, 4.95 - descY, 15, 8, { whole: true })));
  entries.forEach((k, i) => {
    const x = M + i * w;
    marker(x, w, i);
    const tx = x + (w - inner) / 2;
    c.text(k.label, tx, labelY, inner, 0.55, { size: head, bold: true, color: c.fg, align: 'ctr', anchor: labelY < lineY ? 'b' : 'ctr' });
    c.text(k.description, tx, descY, inner, 4.95 - descY, { size: body, align: 'ctr' });
  });
}

// ---------------------------------------------------------------------------
// Package parts
// ---------------------------------------------------------------------------
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const GROUP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const CLR = 'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"';
const bg = (h) => `<p:bg><p:bgPr><a:solidFill><a:srgbClr val="${h}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>`;
const rels = (l) => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${l.map(([id, type, target]) => `<Relationship Id="${id}" Type="${type.startsWith('http') ? type : `${REL}/${type}`}" Target="${target}"/>`).join('')}</Relationships>`;

function themeXml(font) {
  const f = `<a:latin typeface="${esc(font)}"/><a:ea typeface=""/><a:cs typeface=""/>`;
  const c = (n, h) => `<a:${n}><a:srgbClr val="${h}"/></a:${n}>`;
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const ln = (w) => `<a:ln w="${w}">${fill}</a:ln>`;
  const fx = '<a:effectStyle><a:effectLst/></a:effectStyle>';
  return `${HEAD}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="PM Skills"><a:themeElements><a:clrScheme name="PM Skills">${c('dk1', THEME.primaryDark)}${c('lt1', WHITE)}${c('dk2', THEME.primary)}${c('lt2', LIGHT_BG)}${c('accent1', THEME.accent)}${c('accent2', THEME.secondary)}${c('accent3', THEME.tertiary)}${c('accent4', THEME.warm)}${c('accent5', THEME.muted)}${c('accent6', DIVIDER)}${c('hlink', THEME.accent)}${c('folHlink', THEME.tertiary)}</a:clrScheme><a:fontScheme name="PM Skills"><a:majorFont>${f}</a:majorFont><a:minorFont>${f}</a:minorFont></a:fontScheme><a:fmtScheme name="PM Skills"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${ln(6350)}${ln(12700)}${ln(19050)}</a:lnStyleLst><a:effectStyleLst>${fx.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
}

const TITLE_PH = `<p:sp><p:nvSpPr><p:cNvPr id="2" name="Title 1"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="${emu(M)}" y="${emu(0.4)}"/><a:ext cx="${emu(CW)}" cy="${emu(0.75)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="en-US"/><a:t>Title</a:t></a:r></a:p></p:txBody></p:sp>`;

function masterXml() {
  const lvl = [1, 2, 3, 4, 5].map((n) => `<a:lvl${n}pPr marL="0" algn="l"><a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl${n}pPr>`).join('');
  return `${HEAD}<p:sldMaster ${NS}><p:cSld>${bg(LIGHT_BG)}<p:spTree>${GROUP}${TITLE_PH}</p:spTree></p:cSld><p:clrMap ${CLR}/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:defRPr sz="2800" b="1"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mj-lt"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle>${lvl}</p:bodyStyle><p:otherStyle>${lvl}</p:otherStyle></p:txStyles></p:sldMaster>`;
}

const NOTES_SIZE = [6858000, 9144000];
const notesShape = (id, name, ph, y, h, body) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"${ph === 'sldImg' ? ' noRot="1" noChangeAspect="1"' : ''}/></p:cNvSpPr><p:nvPr><p:ph type="${ph}"${ph === 'body' ? ' idx="1"' : ''}/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="${y}"/><a:ext cx="5486400" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>${body}</p:sp>`;
const notesBody = (s) => `<p:txBody><a:bodyPr/><a:lstStyle/>${String(s).split('\n').map((l) => `<a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>${esc(l)}</a:t></a:r></a:p>`).join('')}</p:txBody>`;
const notesTree = (s) => `<p:cSld><p:spTree>${GROUP}${notesShape(2, 'Slide Image', 'sldImg', 1143000, 3086100, '')}${notesShape(3, 'Notes', 'body', 4400550, 3600450, notesBody(s))}</p:spTree></p:cSld>`;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zip with a fixed timestamp, so the same spec always gives the same bytes. */
export function zip(parts) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of parts) {
    const n = Buffer.from(name, 'utf8');
    const raw = Buffer.from(content, 'utf8');
    const data = deflateRawSync(raw, { level: 9 });
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); // version needed
    common.writeUInt16LE(0x0800, 2); // names are UTF-8
    common.writeUInt16LE(8, 4); // deflate
    common.writeUInt16LE(0, 6); // time
    common.writeUInt16LE(0x0021, 8); // date: 1980-01-01
    common.writeUInt32LE(crc32(raw), 10);
    common.writeUInt32LE(data.length, 14);
    common.writeUInt32LE(raw.length, 18);
    common.writeUInt16LE(n.length, 22);
    const sig = Buffer.from([0x50, 0x4b, 3, 4]);
    local.push(sig, common, n, data);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    central.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), common, tail.subarray(0, 14), n);
    offset += 4 + common.length + n.length + data.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(parts.length, 8);
  end.writeUInt16LE(parts.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, dir, end]);
}

function slideXml(s, i, spec, onWarn) {
  const t = TYPES[s.type];
  const dark = (t.fixed ? t.variant : s.variant || t.variant) === 'dark';
  const c = new Canvas(dark);
  DRAW[s.type](c, s, spec);
  if (!['title_dark', 'title_light', 'section', 'closing'].includes(s.type)) {
    const foot = s.footer ?? spec.footerText;
    const w = s.type === 'agenda' ? 3.6 : 7.4;
    if (foot) c.text(foot.replace(/\n/g, ' '), M, 5.2, w, 0.22, { size: fit(foot, w, 0.22, 9, 6), color: c.quiet, anchor: 'ctr', small: true });
    c.text(String(s.slideNum ?? i + 1), W - M - 0.9, 5.2, 0.9, 0.22, { size: 9, color: c.quiet, align: 'r', anchor: 'ctr', small: true });
  }
  const at = `slide ${i + 1} (${s.type})`;
  if (c.spills.length) {
    onWarn(`${at}: the text starting "${c.spills[0].split('\n')[0].slice(0, 30)}" does not fit and will spill out of its box; shorten it or split the slide`);
  } else if (c.smallest < READABLE) onWarn(`${at}: the text only fits at ${c.smallest} pt; shorten it or split the slide`);
  const back = dark ? (['title_dark', 'closing'].includes(s.type) ? THEME.primaryDark : THEME.primary) : LIGHT_BG;
  return `${HEAD}<p:sld ${NS}><p:cSld>${bg(back)}<p:spTree>${GROUP}${c.xml.join('')}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
}

/** Build the .pptx bytes for a valid spec. onWarn gets a message for each slide whose text spills or is very small. */
export function buildDeck(spec, { font = DEFAULT_FONT, onWarn = () => {} } = {}) {
  const n = spec.slides.length;
  const noted = spec.slides.map((s, i) => (s.notes ? i + 1 : 0)).filter(Boolean);
  const hasNotes = noted.length > 0;
  const ct = (part, type) => `<Override PartName="/${part}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`;
  const idx = spec.slides.map((_, i) => i + 1);
  const parts = [];

  parts.push(['[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ct('ppt/presentation.xml', 'presentationml.presentation.main')}${ct('ppt/slideMasters/slideMaster1.xml', 'presentationml.slideMaster')}${ct('ppt/slideLayouts/slideLayout1.xml', 'presentationml.slideLayout')}${ct('ppt/theme/theme1.xml', 'theme')}${idx.map((k) => ct(`ppt/slides/slide${k}.xml`, 'presentationml.slide')).join('')}${hasNotes ? ct('ppt/notesMasters/notesMaster1.xml', 'presentationml.notesMaster') + ct('ppt/theme/theme2.xml', 'theme') + noted.map((k) => ct(`ppt/notesSlides/notesSlide${k}.xml`, 'presentationml.notesSlide')).join('') : ''}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${ct('docProps/app.xml', 'extended-properties')}</Types>`]);
  parts.push(['_rels/.rels', rels([['rId1', 'officeDocument', 'ppt/presentation.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', 'extended-properties', 'docProps/app.xml']])]);
  parts.push(['docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(spec.title.replace(/\n/g, ' '))}</dc:title><dc:creator>${esc(spec.author || '')}</dc:creator></cp:coreProperties>`]);
  parts.push(['docProps/app.xml', `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>PM Skills</Application><Slides>${n}</Slides></Properties>`]);
  parts.push(['ppt/presentation.xml', `${HEAD}<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>${hasNotes ? `<p:notesMasterIdLst><p:notesMasterId r:id="rId${n + 3}"/></p:notesMasterIdLst>` : ''}<p:sldIdLst>${idx.map((k) => `<p:sldId id="${255 + k}" r:id="rId${k + 1}"/>`).join('')}</p:sldIdLst><p:sldSz cx="${emu(W)}" cy="${emu(H)}"/><p:notesSz cx="${NOTES_SIZE[0]}" cy="${NOTES_SIZE[1]}"/></p:presentation>`]);
  parts.push(['ppt/_rels/presentation.xml.rels', rels([['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ...idx.map((k) => [`rId${k + 1}`, 'slide', `slides/slide${k}.xml`]), [`rId${n + 2}`, 'theme', 'theme/theme1.xml'], ...(hasNotes ? [[`rId${n + 3}`, 'notesMaster', 'notesMasters/notesMaster1.xml']] : [])])]);
  parts.push(['ppt/theme/theme1.xml', themeXml(font)]);
  parts.push(['ppt/slideMasters/slideMaster1.xml', masterXml()]);
  parts.push(['ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']])]);
  parts.push(['ppt/slideLayouts/slideLayout1.xml', `${HEAD}<p:sldLayout ${NS} type="titleOnly" preserve="1"><p:cSld name="Title Only"><p:spTree>${GROUP}${TITLE_PH}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`]);
  parts.push(['ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']])]);

  spec.slides.forEach((s, i) => {
    const k = i + 1;
    parts.push([`ppt/slides/slide${k}.xml`, slideXml(s, i, spec, onWarn)]);
    parts.push([`ppt/slides/_rels/slide${k}.xml.rels`, rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ...(s.notes ? [['rId2', 'notesSlide', `../notesSlides/notesSlide${k}.xml`]] : [])])]);
    if (s.notes) {
      parts.push([`ppt/notesSlides/notesSlide${k}.xml`, `${HEAD}<p:notes ${NS}>${notesTree(s.notes)}<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>`]);
      parts.push([`ppt/notesSlides/_rels/notesSlide${k}.xml.rels`, rels([['rId1', 'notesMaster', '../notesMasters/notesMaster1.xml'], ['rId2', 'slide', `../slides/slide${k}.xml`]])]);
    }
  });
  if (hasNotes) {
    parts.push(['ppt/notesMasters/notesMaster1.xml', `${HEAD}<p:notesMaster ${NS}>${notesTree('Notes')}<p:clrMap ${CLR}/></p:notesMaster>`]);
    parts.push(['ppt/notesMasters/_rels/notesMaster1.xml.rels', rels([['rId1', 'theme', '../theme/theme2.xml']])]);
    parts.push(['ppt/theme/theme2.xml', themeXml(font)]);
  }
  return zip(parts);
}

/** A safe file name from outputFileName or the title. Never contains a folder. */
export function fileNameFor(spec) {
  const clean = (s) => s.replace(/\.pptx$/i, '').replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '-').replace(/^[.\s-]+|[.\s-]+$/g, '');
  const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036F]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  const name = clean(spec.outputFileName || '') || slug(spec.title || '') || 'deck';
  return `${/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name) ? `${name}-deck` : name.slice(0, 120)}.pptx`;
}

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------
function main(argv) {
  const usage = 'Usage: node generate-deck.mjs <deck-spec.json> [--output <dir>] [--font <name>] [--force] [--check]';
  const opt = { output: 'output-slideshow-creator', font: DEFAULT_FONT, force: false, check: false };
  const files = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--force' || a === '--check') opt[a.slice(2)] = true;
    else if (a === '--output' || a === '--font') {
      i += 1;
      if (!argv[i]) return [2, usage];
      opt[a.slice(2)] = argv[i];
    } else if (a.startsWith('--')) return [2, `Unknown option ${a}\n${usage}`];
    else files.push(a);
  }
  if (files.length !== 1) return [2, usage];

  let spec;
  try {
    spec = JSON.parse(readFileSync(files[0], 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    return [e instanceof SyntaxError ? 1 : 2, `Could not read ${files[0]}: ${e.message}`];
  }
  const { errors, warnings } = validate(spec);
  // Building before --check returns lets it report text that does not fit.
  const deck = errors.length ? null : buildDeck(spec, { font: opt.font, onWarn: (m) => warnings.push(m) });
  for (const w of warnings) console.error(`Warning: ${w}`);
  if (errors.length) return [1, `The deck spec has ${errors.length} problem(s):\n${errors.map((e) => `  - ${e}`).join('\n')}`];
  if (opt.check) return [0, `The deck spec is valid: ${spec.slides.length} slides, ${warnings.length} warning(s).`];

  const target = join(resolve(opt.output), fileNameFor(spec));
  if (existsSync(target) && !opt.force) return [2, `${target} already exists. Pass --force to replace it, or change outputFileName.`];
  try {
    mkdirSync(resolve(opt.output), { recursive: true });
    writeFileSync(target, deck);
  } catch (e) {
    return [2, `Could not write ${target}: ${e.message}`];
  }
  return [0, `Wrote ${spec.slides.length} slides to ${target}`];
}

// Compare real paths: an installed skill folder is often a link to a shared copy.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [code, message] = main(process.argv.slice(2));
  (code ? console.error : console.log)(message);
  process.exitCode = code;
}
