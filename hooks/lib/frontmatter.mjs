// hooks/lib/frontmatter.mjs - dependency-free reader for a handful of flat keys.
// NOT a YAML parser: an installed plugin's hooks have no node_modules, so they
// cannot import js-yaml. Handles scalar, quoted scalar, and inline-array values.

/** Return the text between the leading `---` fences, or '' if none. */
export function splitFrontmatter(fileText) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fileText);
  return m ? m[1].trim() : '';
}

/** Like splitFrontmatter but WITHOUT trimming, so the root mapping's indentation
 *  survives. Trimming strips the indent of the first key only, which makes a uniformly
 *  indented root look like one top-level key followed by nested ones. */
export function extractFrontmatter(fileText) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fileText);
  return m ? m[1] : '';
}

/** Strip a trailing YAML comment from a raw scalar value, quote- and list-aware.
 *
 *  YAML opens a comment at a `#` that begins the value or is preceded by
 *  whitespace, and never inside a quoted scalar or a flow sequence. Without this
 *  the reader returned the comment as part of the value, so a config copied from
 *  the documented example (`phase: deliver   # a Triple Diamond phase`) parsed as
 *  the whole line and every consumer rejected it as unrecognized - silently, since
 *  this reader fails open by design. Found by adversarial review at the v2.32.0
 *  cut, after the shipped docs had carried the unparseable example since v2.25.0.
 *
 *  Preserved on purpose: `issue#42` (no leading whitespace, so not a comment),
 *  `"Sprint #14 cleanup"` (inside quotes), and `[a, b] # note` (after the list). */
/** Index of the closing quote of a quoted scalar starting at 0, or -1 if unterminated.
 *  Honours both YAML escape forms, because a naive indexOf stops at the first inner
 *  quote and truncates the value: `"say \"hi\" now"` became `say \`, and
 *  `'it''s here'` became `it`. Both are valid YAML and both parsed correctly before
 *  comment stripping was added, so getting this wrong is a regression, not a gap. */
function endOfQuotedScalar(value, quote) {
  for (let i = 1; i < value.length; i++) {
    if (quote === '"' && value[i] === '\\') { i++; continue; }      // \" escape
    if (value[i] !== quote) continue;
    if (quote === "'" && value[i + 1] === "'") { i++; continue; }   // '' literal quote
    return i;
  }
  return -1;
}

function stripComment(value) {
  const first = value[0];
  if (first === '"' || first === "'") {
    const end = endOfQuotedScalar(value, first);
    return end === -1 ? value : value.slice(0, end + 1); // unterminated: leave as-is
  }
  if (first === '[') {
    // Skip quoted items while looking for the closing bracket, so a `]` inside an
    // item does not end the sequence early: `["a]b"]` must not become `["a"]`.
    for (let i = 1; i < value.length; i++) {
      const c = value[i];
      if (c === '"' || c === "'") {
        const end = endOfQuotedScalar(value.slice(i), c);
        if (end === -1) return value; // unterminated item: leave as-is
        i += end;
        continue;
      }
      if (c === ']') return value.slice(0, i + 1);
    }
    return value;
  }
  const m = /(^|\s)#/.exec(value);
  return m ? value.slice(0, m.index) : value;
}

/** Read a scalar field; drop any trailing comment, then strip matching surrounding
 *  quotes. null if absent, or if the value was nothing but a comment. */
export function getField(frontmatter, key) {
  const re = new RegExp('^\\s*' + key + ':\\s*(.+?)\\s*$', 'm');
  const m = re.exec(frontmatter);
  if (!m) return null;
  let v = stripComment(m[1].trim()).trim();
  if (!v) return null; // `key:   # only a comment` reads as unset, not as ''
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
  }
  return v;
}

/** Keep only the root mapping's own lines, dedented, so a key nested inside an extension
 *  mapping (`ext:` then a deeper `memory_auto_append: true`) cannot be mistaken for the
 *  root key of the same name. getField matches an indented key by design, which is
 *  wrong for a file where the root key is an opt-in switch. The root indentation is the
 *  indent of the first content line, so a uniformly indented root (valid YAML) still
 *  reads. Pass an UNTRIMMED frontmatter (extractFrontmatter) and feed the result to
 *  getField or getList. */
export function topLevelOnly(frontmatter) {
  const lines = frontmatter.split(/\r?\n/);
  const first = lines.find((l) => l.trim() !== '' && !/^\s*#/.test(l));
  if (first === undefined) return '';
  const root = /^ */.exec(first)[0].length;
  const prefix = ' '.repeat(root);
  return lines
    .filter((l) => l.startsWith(prefix) && l.length > root && !/^\s/.test(l.slice(root)))
    .map((l) => l.slice(root))
    .join('\n');
}

/** Read an inline array field `key: [a, b]`. [] if absent or not an array.
 *  Strips matching quotes on each item, so `["em-dash"]` yields `em-dash`. */
export function getList(frontmatter, key) {
  const raw = getField(frontmatter, key);
  if (!raw || !raw.startsWith('[') || !raw.endsWith(']')) return [];
  return raw
    .slice(1, -1)
    .split(',')
    .map((s) => s.trim().replace(/^["']|["']$/g, '').trim())
    .filter(Boolean);
}
