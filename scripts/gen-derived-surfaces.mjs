// scripts/gen-derived-surfaces.mjs - the zero-drift generator for the derived
// count surfaces on the front-door README and the three plugin manifests.
// WS-Z2 / M-36. Spec: docs/internal/release-plans/v2.31.0/spec_zero-drift-program.md
// (REQ-Z2.1 .. REQ-Z2.8). Companion to scripts/gen-skill-manifest.mjs, whose
// pattern this copies: single-source Node, a sibling .test.mjs, EOL-agnostic
// comparison, a --check tripwire that exits non-zero on drift, and loud marker
// refusal when a generated region's marker pair is missing.
//
// Modes:
//   node scripts/gen-derived-surfaces.mjs           rewrite every derived surface in place
//   node scripts/gen-derived-surfaces.mjs --check    exit non-zero if any surface is stale
//   node scripts/gen-derived-surfaces.mjs --about    print ONLY the GitHub About string
//
// SOURCE OF TRUTH. Every count comes from skill-manifest.json (itself generated
// from skills/*/SKILL.md frontmatter by gen-skill-manifest.mjs and CI-gated).
// This generator never re-derives counts from disk; it reads the manifest catalog,
// so a count is wrong in exactly one place or nowhere.
//
// EMIT TARGETS (PR1 / this stage - README catalog + the 3 manifest descriptions):
//
//   README.md, between explicit HTML-comment markers (the AGENTS.md skills-catalog
//   precedent). Two catalog regions are owned:
//     <!-- pmskills:catalog-badges:start ... --> ... <!-- pmskills:catalog-badges:end -->
//         the four Skill Library count badges (phase / foundation / tool / utility).
//     <!-- pmskills:catalog-table:start  ... --> ... <!-- pmskills:catalog-table:end -->
//         the Classification | Count | What's in it summary table.
//   These are DISTINCT from the pre-existing count-exempt:start/end markers, which
//   only EXEMPT historical prose from the count gate; these GENERATE content.
//   The README version badge line and the "Current version" row are ALSO generator-
//   owned (added post-S1, issue #136): the version badge under
//   pmskills:version-badge:start/end and the "At a Glance" table (which carries the
//   Current-version row) under pmskills:version-row:start/end, both sourced from
//   .claude-plugin/plugin.json's version. This replaces an earlier design where
//   release-please's Generic README updater owned these two lines via
//   x-release-please-version annotations: the v2.31.0 S1 shadow run found that
//   updater's semver regex reads the badge URL's "2.31.0-blue" as a version plus a
//   "-blue.svg" prerelease token and replaces the whole match, corrupting the
//   shields.io URL. release-please no longer touches README.md at all (its
//   extra-files entry for README.md is removed in release-please-config.json); the
//   generator is the only write path for both lines now, same as every other
//   count-bearing region here.
//   ZD-2 = A (2026-07-04): the mega-README keeps its full length; only the
//   count-bearing catalog regions become generator-owned. No section is removed.
//
//   The three plugin manifest description headlines, via the pmskills:manifest-desc
//   ownership convention. A JSON string cannot carry an HTML-comment marker, so
//   ownership is by EXACT FIELD + a delimiter rule instead (REQ-Z2.5, spec OQ-3):
//     .claude-plugin/plugin.json      $.description
//     .claude-plugin/marketplace.json $.plugins[0].description
//     .codex-plugin/plugin.json       $.interface.longDescription
//   The generator owns the count-bearing HEADLINE only: everything before the first
//   vN.N.N version-narration token (the same boundary scripts/check-count-phrases.mjs
//   uses via manifestHeadline). The authored per-version narration tail after that
//   token - which carries the latest release's theme in full authored detail - stays
//   hand-maintained (ZD-2 = A / OQ-3 option A: keep the tail authored, do not retire
//   it here). --check compares the current headline against a freshly rendered one;
//   a hand-edited count in a headline fails CI exactly like a marker hand-edit.
//   The write path replaces only the headline substring, preserving the tail and all
//   other JSON formatting byte-for-byte (a targeted value-literal swap, not a
//   JSON re-serialization, so marketplace.json's compact single-line objects survive).
//
//   The marketplace RELEASE PIN (version + source.ref) is a fourth manifest-owned
//   target (WS-6 item (b), issue #136, v2.32.0): .claude-plugin/marketplace.json's
//   $.plugins[0].version must equal plugin.json's version, and $.plugins[0].source.ref
//   must equal "v" + that version (the self-referential ref both tagged trees carry by
//   design; v2.31.1 plan, G2.5 finding 1). release-please's jsonpath extra-files entry
//   for marketplace.json is REMOVED (release-please-config.json): its JSON updater
//   re-serializes the whole file (destroying the compact single-line objects) and
//   cannot write the v-prefixed ref at all - the same failure class that moved the
//   README version badge into this generator post-S1. The pin advances both fields
//   with the identical targeted value-literal swap used for the headlines, so
//   formatting survives byte-for-byte. .github/workflows/release-please-regen.yml
//   (WS-6 item (a)) runs this generator on release-please's own Release PR branch, so
//   the pin advances there without a hand-fix.
//
// PR2+PR3 (this stage, combined into one commit) extend this same generator with two
// more emit targets - do NOT create a second one:
//
//   The single-source quickstart (REQ-Z2.3). QUICKSTART.md and
//   site/src/content/docs/getting-started/quickstart.md both render their body from
//   ONE shared fragment (scripts/data/quickstart-fragment.md) inside
//   pmskills:quickstart:start/end markers, so the historical "67 vs 68" divergence
//   between the two copies is structurally impossible. Every count token in the
//   fragment is interpolated from the catalog; the only per-target difference is a
//   small link table (QUICKSTART_LINKS) for the handful of URLs that must legitimately
//   differ (absolute github.io links from the repo root vs Starlight-relative links
//   from inside the site) - never a second copy of the prose. Each surface keeps its
//   own frontmatter/H1 outside the marker.
//
//   The sub-agent compatibility matrix (REQ-Z2.4/REQ-Z2.7) at
//   site/src/content/docs/reference/sub-agent-compatibility.md, inside a
//   pmskills:compat-matrix:start/end marker. The sub-agent NAME list cannot come from
//   skill-manifest.json (catalog.sub_agents is a count, not a roster), so it is read
//   from agents/*.md and cross-joined against a small committed per-client status data
//   file (scripts/data/sub-agent-compat.json, seeded verbatim from the matrix it
//   replaces); a sub-agent present in one but not the other fails the run loudly
//   instead of silently drifting. The "as of vX.Y.Z" stamp is derived from
//   .claude-plugin/plugin.json's version, the same canonical source
//   scripts/validate-version-consistency.sh already treats as authoritative.
//
// PR4 (this stage, WS-Z3 / REQ-Z3.1-Z3.6) extends the generator a third time with the
// release-notes mirrors, replacing three of the six historical per-release note copies
// (plan_v2.31.0.md's "How the G2 release-surface checklist changes" table):
//
//   The README recent-releases mirror (REQ-Z3.1), inside pmskills:latest-release:start/end,
//   replacing BOTH the ~250-line "Recent Updates" per-version <details> history AND the
//   second "Quick Release History" changelog table (that table folds into this one mirror,
//   so there is exactly one release-history location in README.md). It shows the top
//   RECENT_RELEASES_COUNT (3) CHANGELOG.md sections as a compact table: version, date, a
//   one-line theme, and links to the GitHub release tag + the CHANGELOG anchor. The theme is
//   the CHANGELOG section's own leading bold sentence (e.g. "**Trust repair + hygiene.**"),
//   never the full paragraph, so a future maintainer's count-bearing elaboration sentence
//   (which historically always follows the theme, never sits inside it) cannot leak a stale-
//   looking phrase into this generated block; the block is still wrapped in count-exempt as a
//   second, free layer of defense against that possibility. This is a genuine content
//   reduction versus the ~250 hand-written lines it replaces (older per-version detail is
//   still one click away via CHANGELOG.md / the site changelog / the GitHub Releases page),
//   which is the explicit design of REQ-Z3.1 ("collapse... to ONE generated... mirror"),
//   distinct from WS-Z2's "no slimming" rule for the catalog badges/table above (that rule
//   governs count metadata, not duplicated release-history prose).
//
//   The site changelog.md top mirror (REQ-Z3.2), inside the same-named
//   pmskills:changelog-mirror:start/end marker, replacing the hand-CONDENSED newest-section
//   paragraph that a maintainer used to rewrite by hand every release with a VERBATIM copy of
//   CHANGELOG.md's newest section's lead paragraph (the text between its heading and the first
//   "### " subsection), plus the same "Full details in root CHANGELOG.md and
//   docs/releases/Release_vX.Y.Z.md" trailer the older, still-authored entries below it
//   already carry. Only the single newest section is generated ("top mirror... from
//   CHANGELOG.md's newest section", REQ-Z3.2); everything below the marker stays authored,
//   exactly as WS-Z2's manifest-description headline/tail split leaves its narration tail
//   authored.
//
//   The releases/index.md top rows (REQ-Z3.3), inside pmskills:releases-index:start/end. The
//   marker wraps the WHOLE table (header through the oldest row), not just the new rows,
//   because an HTML-comment marker interleaved mid-table would be a block-level construct
//   that fragments GFM table parsing into two separate tables; wrapping the whole table
//   avoids that risk entirely. The render function then rebuilds the table as [freshly
//   generated top RECENT_RELEASES_COUNT rows] + [every other row preserved VERBATIM from the
//   file's own current state] - the same self-referential "regenerate the head, keep the tail
//   as committed" shape `evalManifest` already uses for the manifest description tail. Each
//   fresh row's version/date come from CHANGELOG.md (authoritative, uniform "## [X.Y.Z] -
//   date" format); the "highlight" cell comes from that version's release page's OWN
//   frontmatter `description` field, since release-page front matter does not reliably carry
//   a parseable date across the corpus (older pages format it as body prose, not frontmatter)
//   while CHANGELOG.md always does. This is a deliberate, documented resolution of REQ-Z3.3's
//   "generated from the per-release page front-matter (version, date, highlight)": highlight
//   from the page, version+date from CHANGELOG, both ultimately traceable to the one release
//   the row describes. A release with no frontmatter `description` fails the run loudly
//   rather than emitting a blank cell.
//
// The release-please --about string (REQ-Z1.7) is implemented below (renderAboutString,
// WS-6 addendum 2026-08-09). The maintainer syncs the repo description with it by hand
// at G4; the automated release-please step was removed in v2.36.0 (issue #267) because
// its token cannot update repository metadata. --about prints ONLY the string; stdout is the interface.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';

// ---- README generated-region markers -------------------------------------------------

const MARK = (name, instruction = 'edit skill frontmatter, not this block') =>
  `<!-- pmskills:${name}:start (generated by scripts/gen-derived-surfaces.mjs; ${instruction}) -->`;
const END = (name) => `<!-- pmskills:${name}:end -->`;

export const BADGES_START = MARK('catalog-badges');
export const BADGES_END = END('catalog-badges');
export const TABLE_START = MARK('catalog-table');
export const TABLE_END = END('catalog-table');

// CRLF -> LF so every --check comparison is line-ending agnostic (Windows CI checks
// out *.md as CRLF; the generated block is LF). Same as gen-skill-manifest.mjs.
export const normalizeEol = (s) => s.replace(/\r\n/g, '\n');

// The boundary between the generator-owned count headline and the authored
// version-narration tail of a manifest description: the first vN.N.N token.
const VERSION_TOKEN = /\bv\d+\.\d+\.\d+/;

function fail(msg) {
  throw new Error(msg);
}

// ---- catalog source ------------------------------------------------------------------

/** Parse skill-manifest.json text and return its catalog, failing loudly if the
 *  count keys this generator depends on are absent. Pure: takes the file text. */
export function loadCatalog(manifestText) {
  let obj;
  try {
    obj = JSON.parse(manifestText);
  } catch (e) {
    fail(`skill-manifest.json: invalid JSON (${e.message})`);
  }
  const c = obj && obj.catalog;
  if (!c || typeof c !== 'object') fail('skill-manifest.json: missing catalog object');
  for (const k of ['skills', 'phase', 'foundation', 'utility', 'tool', 'sub_agents']) {
    if (typeof c[k] !== 'number') fail(`skill-manifest.json: catalog.${k} missing or not a number`);
  }
  return c;
}

// ---- README renderers ----------------------------------------------------------------

/** The four Skill Library count badges. Every count is interpolated from the
 *  catalog; both the badge label and the alt text carry it. Trailing newline so
 *  the :end marker lands on its own line (the spliceAgents contract). */
export function renderCatalogBadges(c) {
  return [
    '<p>',
    `  <img src="https://img.shields.io/badge/Phase-${c.phase}_skills-7c3aed?style=for-the-badge" alt="Phase Skills: ${c.phase}">`,
    `  <img src="https://img.shields.io/badge/Foundation-${c.foundation}_skills-059669?style=for-the-badge" alt="Foundation Skills: ${c.foundation}">`,
    `  <img src="https://img.shields.io/badge/Tool_Families-${c.tool}_skills-0284c7?style=for-the-badge" alt="Tool Family Skills: ${c.tool}">`,
    `  <img src="https://img.shields.io/badge/Utility-${c.utility}_skills-ea580c?style=for-the-badge" alt="Utility Skills: ${c.utility}">`,
    '</p>',
    '',
  ].join('\n');
}

/** The Classification | Count | What's in it summary table. The Count column is
 *  generator-owned (from the catalog); the descriptive "What's in it" prose is
 *  authored structural text that lives inside this config, the single home for it
 *  (the FOUNDATION_NOTE / TOOL_INTRO precedent in gen-skill-manifest.mjs). The
 *  count values are two digits today, so the column padding is stable. */
export function renderCatalogTable(c) {
  return [
    "| Classification                       | Count | What's in it                                                                                         |",
    '| ------------------------------------ | ----: | ---------------------------------------------------------------------------------------------------- |',
    `| **Phase** (Triple Diamond)           | ${c.phase}    | One skill per major PM activity across Discover, Define, Develop, Deliver, Measure, and Iterate      |`,
    `| **Foundation** (cross-cutting)       | ${c.foundation}    | Persona, lean canvas, OKRs, prioritized action plan, stakeholder briefings, and the full meeting skills family |`,
    `| **Utility** (meta-tooling)           | ${c.utility}    | pm-skill-builder, pm-skill-validate, pm-skill-iterate, pm-workflow-builder, pm-workflow-orchestrator, mermaid-diagrams, slideshow-creator, update-pm-skills, and helpers |`,
    `| **Tool Families** (workshop methods) | ${c.tool}    | Foundation Sprint family (7) + Design Sprint family (7) + note-and-vote (1)                          |`,
    '',
  ].join('\n');
}

/** Splice a generated block between its markers. Refuses (loudly) unless both
 *  markers are present in order - the spliceAgents contract, so a hand edit that
 *  drops a marker fails the run instead of writing into the wrong place. */
export function splice(text, startMarker, endMarker, block) {
  const s = text.indexOf(startMarker);
  const e = text.indexOf(endMarker);
  if (s === -1 || e === -1 || e < s) {
    fail(`README.md: marker pair not found (${startMarker} / ${endMarker}); refusing to write`);
  }
  return `${text.slice(0, s + startMarker.length)}\n${block}${text.slice(e)}`;
}

export const README_REGIONS = [
  { start: BADGES_START, end: BADGES_END, render: renderCatalogBadges },
  { start: TABLE_START, end: TABLE_END, render: renderCatalogTable },
];

// ---- README version badge + Current-version row (post-S1 fix, issue #136) ------------

// release-please's Generic README updater treated the badge URL's "2.31.0-blue" as a
// SemVer version plus a "-blue.svg" prerelease token and replaced the whole match,
// silently dropping "-blue.svg" from the shields.io URL (found on the v2.31.0 S1 shadow
// run, issue #136). The fix: both lines stop being release-please's problem. They are
// generator-owned instead, sourced from .claude-plugin/plugin.json's version, the same
// file scripts/validate-version-consistency.sh already treats as canonical.
// release-please's extra-files entry for README.md is removed entirely
// (release-please-config.json); there is nothing left in this file for its Generic
// updater to act on.

export const VERSION_BADGE_START = MARK('version-badge', 'edit .claude-plugin/plugin.json, not this block');
export const VERSION_BADGE_END = END('version-badge');

/** The single version badge <img> line near the top of the README. One line, sourced
 *  from plugin.json's version; no table/GFM structure to worry about here. */
export function renderVersionBadge(version) {
  return `    <img src="https://img.shields.io/badge/version-${version}-blue.svg?style=flat-square" alt="Version">\n`;
}

export const VERSION_ROW_START = MARK('version-row', 'edit .claude-plugin/plugin.json, not this block');
export const VERSION_ROW_END = END('version-row');

/** The "Current version" row lives inside the Project Status "At a Glance" table. The
 *  marker wraps the WHOLE table, not just that one row, for the same reason
 *  RELEASES_INDEX_START/END (below) wraps its whole table: an HTML-comment marker
 *  interleaved between GFM table rows is a block-level construct that fragments table
 *  parsing into two separate tables. The render function reproduces every line of the
 *  block VERBATIM and rewrites only the version-shaped tokens on the one line that
 *  carries "Current version" - the rest of the table (skill count, sub-agents,
 *  workflows, and so on) is untouched by this emit target and stays whatever the file
 *  already had. Fails loudly if that row is not found, rather than silently leaving a
 *  stale version in place. Pure. */
export function renderVersionRowTable(existingBlock, version) {
  // existingBlock is a raw slice starting right after the start marker's own text, so its
  // very first character is always the newline that ends the marker's line - the same
  // newline splice() unconditionally re-inserts on write. Strip exactly that one so a
  // regen does not grow an extra blank line above the table every run (CRLF-safe).
  const lines = existingBlock.replace(/^\r?\n/, '').split('\n');
  const idx = lines.findIndex((l) => l.includes('**Current version**'));
  if (idx === -1) fail('README.md: "Current version" row not found inside the pmskills:version-row marker; refusing to write');
  lines[idx] = lines[idx].replace(/v\d+\.\d+\.\d+/g, `v${version}`);
  return lines.join('\n');
}

// ---- manifest description headlines --------------------------------------------------

/** The generator-owned count HEADLINE of a manifest description: everything before
 *  the first vN.N.N version token. Matches check-count-phrases.mjs manifestHeadline. */
export function descriptionHeadline(desc) {
  const m = desc.match(VERSION_TOKEN);
  return m ? desc.slice(0, m.index) : desc;
}

/** The authored version-narration tail: from the first vN.N.N token onward. */
export function descriptionTail(desc) {
  const m = desc.match(VERSION_TOKEN);
  return m ? desc.slice(m.index) : '';
}

// Per-manifest count-headline templates. Each reproduces the current authored
// wording verbatim with the counts (and sub-agent count) interpolated from the
// catalog, ending with the trailing space that precedes the version tail. The
// sub-agent NAME roster is authored literal text: the count is drift-gated (by
// this generator and by check-count-phrases), a name-list change is a deliberate
// release edit here.
const SUBAGENTS = 'pm-critic, pm-skill-auditor, pm-changelog-curator, pm-release-conductor, pm-workflow-orchestrator, pm-skill-router';

export function renderManifestHeadline(id, c) {
  switch (id) {
    case 'plugin':
      return `${c.skills} product management skills (${c.phase} phase + ${c.foundation} foundation + ${c.utility} utility + ${c.tool} tool) plus ${c.sub_agents} sub-agents (${SUBAGENTS}) for AI agents covering the full product lifecycle from discovery through iteration. `;
    case 'marketplace':
      return `${c.skills} PM skills (${c.phase} phase + ${c.foundation} foundation + ${c.utility} utility + ${c.tool} tool) plus ${c.sub_agents} sub-agents (${SUBAGENTS}) covering the full product lifecycle. `;
    case 'codex':
      return `${c.skills} product management skills across the full product lifecycle, including PRDs, user stories, acceptance criteria, OKRs, lean canvas, personas, meeting artifacts, discovery synthesis, measurement planning, release notes, workshop tools, workflow authoring and ad-hoc chaining, and pm-skills lifecycle utilities. `;
    default:
      return fail(`renderManifestHeadline: unknown manifest id "${id}"`);
  }
}

// Field locators. `get` reads the owned description string from a parsed manifest.
export const MANIFEST_SPECS = [
  { id: 'plugin', file: '.claude-plugin/plugin.json', get: (o) => o.description },
  { id: 'marketplace', file: '.claude-plugin/marketplace.json', get: (o) => o.plugins[0].description },
  { id: 'codex', file: '.codex-plugin/plugin.json', get: (o) => o.interface.longDescription },
];

/** The stale/current verdict for one manifest description, plus the new value to
 *  write if stale. Pure: takes the current description string and the catalog. */
export function evalManifest(id, currentValue, c) {
  const expected = renderManifestHeadline(id, c);
  const current = descriptionHeadline(currentValue);
  const stale = normalizeEol(current) !== normalizeEol(expected);
  return { stale, newValue: expected + descriptionTail(currentValue) };
}

/** The version a description tail opens on, or null when it carries no tail. Pure. */
export function tailLeadVersion(desc) {
  const m = descriptionTail(desc).match(/^v(\d+\.\d+\.\d+)/);
  return m ? m[1] : null;
}

/**
 * C2 (doc-currency-program.md): does the authored tail still pitch the shipped version?
 *
 * The tail is everything from the first vN.N.N token onward. `evalManifest` carries it
 * through verbatim because it is authored prose, which is exactly why nothing checked it
 * and why all three tails still pitched v2.32.0 two days after v2.33.0 shipped.
 *
 * Only the LEADING token is asserted. A tail may legitimately narrate an older release
 * further along ("the workflow engine added in v2.24.0"), and flagging every token in
 * sight is the heuristic that had `check-version-references` reporting 1287 findings at a
 * near-zero true-positive rate until it was retired. This asserts the one token that
 * makes a currency claim: the one the sentence opens on.
 *
 * A description with no tail at all is not stale. It makes no version claim, so there is
 * nothing here to be wrong; the headline check above owns that whole string.
 */
export function evalManifestTail(desc, version) {
  const lead = tailLeadVersion(desc);
  return { lead, stale: lead !== null && lead !== version };
}

// ---- marketplace release pin (WS-6 item (b), issue #136) -----------------------------

/** Swap one exact value literal, refusing (loudly) unless it appears exactly once in the
 *  text - the same posture as the description-headline write path in main(). Pure. */
export function swapValueLiteralOnce(text, oldLit, newLit, file) {
  const count = text.split(oldLit).length - 1;
  if (count !== 1) fail(`${file}: expected exactly one occurrence of ${oldLit} (found ${count}); refusing to write`);
  return text.replace(oldLit, newLit);
}

/** The stale/current verdict for the marketplace release pin: plugins[0].version must
 *  equal plugin.json's version and plugins[0].source.ref must equal "v" + version (the
 *  self-referential ref the tagged tree carries by design). newText preserves every
 *  other byte of the file - a targeted value-literal swap, never a re-serialization,
 *  which is exactly why this target lives here and not in a release-please jsonpath
 *  extra-files entry (that updater reformats the file and cannot produce the v prefix).
 *  Narration version tokens inside the description are safe: the swap literals carry
 *  the full `"key": "value"` shape, which prose never does. Pure. */
export function evalMarketplacePin(rawText, version) {
  let obj;
  try {
    obj = JSON.parse(rawText);
  } catch (e) {
    fail(`.claude-plugin/marketplace.json: invalid JSON (${e.message})`);
  }
  const p = obj && Array.isArray(obj.plugins) && obj.plugins[0];
  if (!p || typeof p.version !== 'string' || !p.version) fail('.claude-plugin/marketplace.json: plugins[0].version missing or not a string');
  if (!p.source || typeof p.source.ref !== 'string' || !p.source.ref) fail('.claude-plugin/marketplace.json: plugins[0].source.ref missing or not a string');
  const wantRef = `v${version}`;
  if (p.version === version && p.source.ref === wantRef) return { stale: false, newText: rawText };
  let next = rawText;
  if (p.version !== version) next = swapValueLiteralOnce(next, `"version": "${p.version}"`, `"version": "${version}"`, '.claude-plugin/marketplace.json');
  if (p.source.ref !== wantRef) next = swapValueLiteralOnce(next, `"ref": "${p.source.ref}"`, `"ref": "${wantRef}"`, '.claude-plugin/marketplace.json');
  return { stale: true, newText: next };
}

// ---- GitHub About string (REQ-Z1.7; WS-6 addendum, issue #136) -----------------------

/** The GitHub repo About description, derived from the catalog - the string the
 *  maintainer pastes onto the repo at G4 (REQ-Z1.7; the automated release-please
 *  step was removed in v2.36.0, issue #267), superseding R-02's one-time manual fix. Reproduces the
 *  live About wording verbatim with every count interpolated (the
 *  renderManifestHeadline convention); the sample count and license are authored
 *  literals, so changing them is a deliberate release edit here. Single line, no
 *  banned dash characters, comfortably under the ~350-char display guidance the
 *  runbook's Section 10.5.1 works to. Pure. */
export function renderAboutString(c) {
  return `${c.skills} plug-and-play, best-practice product management skills for AI agents: ${c.phase} Triple Diamond phase + ${c.foundation} foundation + ${c.utility} utility + ${c.tool} tool (Foundation Sprint + Design Sprint). Plus ${c.sub_agents} sub-agents, workflows, 200+ output samples, guides, and CI-enforced contracts. Apache 2.0.`;
}

// ---- shared quickstart fragment (QUICKSTART.md + the site quickstart) ----------------

export const QUICKSTART_START = MARK('quickstart', 'edit scripts/data/quickstart-fragment.md, not this block');
export const QUICKSTART_END = END('quickstart');

// The only legitimate per-target difference: a handful of links that must be absolute
// (QUICKSTART.md is read raw off GitHub, with no site routing under it) on the root
// surface and Starlight-relative on the site surface. Every word of prose and every
// count comes from the ONE fragment file, so the two surfaces can never diverge on
// anything but these looked-up strings.
export const QUICKSTART_LINKS = {
  root: {
    PLATFORMS_LINK: 'https://product-on-purpose.github.io/pm-skills/getting-started/platforms/',
    WALKTHROUGH_LINK: 'https://product-on-purpose.github.io/pm-skills/getting-started/',
    LIFECYCLE_GUIDE_LINK: 'https://product-on-purpose.github.io/pm-skills/guides/pm-skill-lifecycle/',
    LEARN_MORE_LINKS: [
      '- Full documentation: https://product-on-purpose.github.io/pm-skills/',
      '- GitHub repository: https://github.com/product-on-purpose/pm-skills',
      '- Skill specification: https://agentskills.io/specification',
    ].join('\n'),
  },
  site: {
    PLATFORMS_LINK: 'platforms.md',
    WALKTHROUGH_LINK: 'index.md',
    LIFECYCLE_GUIDE_LINK: '../guides/pm-skill-lifecycle.md',
    LEARN_MORE_LINKS: [
      '- Full documentation: [pm-skills docs home](../)',
      '- Skill specification: https://agentskills.io/specification',
    ].join('\n'),
  },
};

/** Render the shared quickstart body for one target ('root' | 'site'): every
 *  {{COUNT_TOKEN}} is interpolated from the catalog (so a catalog change can never
 *  leave one surface behind), every {{LINK_TOKEN}} from QUICKSTART_LINKS[target].
 *  Fails loudly on an unknown target or an unresolved token, so a typo'd token cannot
 *  silently ship as literal "{{...}}" text on the rendered page. */
export function renderQuickstartBody(fragmentText, c, target) {
  const links = QUICKSTART_LINKS[target];
  if (!links) fail(`renderQuickstartBody: unknown target "${target}"`);
  const tokens = {
    SKILLS: c.skills,
    PHASE: c.phase,
    FOUNDATION: c.foundation,
    UTILITY: c.utility,
    TOOL: c.tool,
    COMMANDS: c.commands,
    WORKFLOW_COMMANDS: c.commands - 1,
    WORKFLOWS: c.workflows,
    WORKFLOWS_MINUS_3: c.workflows - 3,
    ...links,
  };
  return fragmentText.replace(/\{\{(\w+)\}\}/g, (m, name) => {
    if (!(name in tokens)) fail(`renderQuickstartBody: unresolved token {{${name}}}`);
    return String(tokens[name]);
  });
}

// The two rendered surfaces, repo-root-relative. Same fragment, same catalog, one
// target string apiece; this is the whole list a future third quickstart copy would
// join, not a second source of truth.
export const QUICKSTART_TARGETS = [
  { rel: 'QUICKSTART.md', target: 'root', label: 'QUICKSTART.md' },
  { rel: 'site/src/content/docs/getting-started/quickstart.md', target: 'site', label: 'site quickstart' },
];

// ---- sub-agent compatibility matrix ---------------------------------------------------

export const COMPAT_START = MARK('compat-matrix', 'edit scripts/data/sub-agent-compat.json, not this block');
export const COMPAT_END = END('compat-matrix');

// ---- release-notes mirrors (PR4, WS-Z3) -----------------------------------------------

export const LATEST_RELEASE_START = MARK('latest-release', 'edit CHANGELOG.md, not this block');
export const LATEST_RELEASE_END = END('latest-release');
export const CHANGELOG_MIRROR_START = MARK('changelog-mirror', 'edit CHANGELOG.md, not this block');
export const CHANGELOG_MIRROR_END = END('changelog-mirror');
export const RELEASES_INDEX_START = MARK('releases-index', 'edit CHANGELOG.md + the release page frontmatter, not this block');
export const RELEASES_INDEX_END = END('releases-index');

// How many of the newest CHANGELOG.md sections the README mirror and the releases/index.md
// top rows carry (REQ-Z3.1's "top ~3"). The site changelog mirror carries exactly the single
// newest section (REQ-Z3.2's "newest section", singular), so it does not use this constant.
export const RECENT_RELEASES_COUNT = 3;

/** The current release version, read from .claude-plugin/plugin.json - the same file
 *  scripts/validate-version-consistency.sh already treats as the one canonical version
 *  source the other manifests + the README badge/row are checked against. Used to
 *  derive the compat-matrix "as of" stamp so it moves with a real version bump instead
 *  of needing its own hand-edit. */
export function currentVersion(pluginJsonText) {
  const v = JSON.parse(pluginJsonText).version;
  if (typeof v !== 'string' || !v) fail('.claude-plugin/plugin.json: version missing or not a string');
  return v;
}

/** Sub-agent ids: one per agents/*.md file (excluding a README), mirroring
 *  check-count-phrases.mjs's deriveAgents. skill-manifest.json's catalog.sub_agents is
 *  a COUNT only, not a roster, so the matrix's row list has to come from the real
 *  files; the count is still cross-checked below so a mismatch cannot pass silently. */
export function discoverAgentIds(agentsDir) {
  return readdirSync(agentsDir)
    .filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md')
    .map((f) => f.slice(0, -3))
    .sort();
}

/** Cross-join the real agent-file ids against the status data file's rows, returning
 *  the rows in the data file's own declared display order. Fails loudly - the same
 *  posture as gen-skill-manifest.mjs's "unknown tool family" guard - on a sub-agent
 *  added but not documented, a status row for a sub-agent that no longer exists, or a
 *  catalog.sub_agents count that disagrees with the real agents/ file count. */
export function crossJoinSubAgents(agentIds, data, catalogSubAgents) {
  const dataIds = data.sub_agents.map((a) => a.id);
  const missing = agentIds.filter((id) => !dataIds.includes(id));
  const orphaned = dataIds.filter((id) => !agentIds.includes(id));
  if (missing.length) fail(`sub-agent-compat.json: no status row for ${missing.join(', ')} (present in agents/, missing from the data file)`);
  if (orphaned.length) fail(`sub-agent-compat.json: orphan status row for ${orphaned.join(', ')} (in the data file, no matching agents/*.md)`);
  if (catalogSubAgents !== agentIds.length) fail(`skill-manifest.json catalog.sub_agents (${catalogSubAgents}) does not match the agents/ file count (${agentIds.length})`);
  return data.sub_agents;
}

/** The "## Cross-Client Status" heading + intro + table, reproducing the hand-authored
 *  block it replaces (content-equivalent by construction): the version and the
 *  sub-agent count are derived, the per-row cells and the intro's authored tail come
 *  from the status data file (REQ-Z2.4/REQ-Z2.7). */
export function renderCompatMatrixBlock(data, rows, catalogSubAgents, version) {
  const header = `| Sub-agent | Dispatch skill | ${data.clients.join(' | ')} |`;
  const sep = `|${'---|'.repeat(data.clients.length + 2)}`;
  return [
    `## Cross-Client Status (as of v${version})`,
    '',
    `This matrix now covers all ${catalogSubAgents} ${data.intro_tail}`,
    '',
    header,
    sep,
    ...rows.map((r) => `| ${r.label} | ${r.dispatch} | ${r.cells.join(' | ')} |`),
    '',
  ].join('\n');
}

// ---- CHANGELOG.md parsing (PR4, WS-Z3: the one source for all three notes mirrors) -----

/** Split CHANGELOG.md into its dated "## [X.Y.Z] - YYYY-MM-DD" sections, newest first (the
 *  file's own order), each with the raw body text between its heading and the next heading
 *  (trimmed). "## [Unreleased]" (and any other non-dated "## [" heading) closes whatever
 *  section was open and starts nothing, so its contents - normally none - are never
 *  captured. Pure. Every one of this generator's three notes mirrors reads through this one
 *  function, so a change to CHANGELOG.md's heading format only has to be re-taught here. */
export function parseChangelogSections(changelogText) {
  const lines = normalizeEol(changelogText).split('\n');
  const DATED_HEADING = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})\s*$/;
  const sections = [];
  let current = null;
  for (const line of lines) {
    const m = DATED_HEADING.exec(line);
    if (m) {
      if (current) sections.push(current);
      current = { version: m[1], date: m[2], lines: [] };
      continue;
    }
    if (/^## \[/.test(line)) {
      if (current) sections.push(current);
      current = null;
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current) sections.push(current);
  return sections.map((s) => ({ version: s.version, date: s.date, body: s.lines.join('\n').trim() }));
}

/** The newest N dated sections (file order = newest first). Fails loudly if CHANGELOG.md
 *  does not carry at least N, rather than silently rendering a shorter mirror. Pure. */
export function topChangelogSections(changelogText, n) {
  const sections = parseChangelogSections(changelogText);
  if (sections.length < n) fail(`CHANGELOG.md: only ${sections.length} dated section(s) found, need at least ${n}`);
  return sections.slice(0, n);
}

/** The one-line THEME of a section: its own leading bold sentence (e.g.
 *  "Trust repair + hygiene."), never the full paragraph - the count-bearing elaboration that
 *  historically always follows the theme, never sits inside it, must not leak into a mirror
 *  that check-count-phrases.mjs scans (README.md is in its MD_SURFACES). Fails loudly if a
 *  section does not open with a bold run, rather than guessing. Pure. */
export function extractTheme(body) {
  const m = /^\*\*(.+?)\*\*/.exec(body);
  if (!m) fail(`CHANGELOG.md: expected a bold lead theme sentence, got: ${JSON.stringify(body.slice(0, 80))}`);
  return m[1].trim();
}

/** The lead paragraph of a section: everything before its first "### " subsection heading
 *  (or the whole body, if it has none). This is what the site changelog mirror reproduces
 *  verbatim (REQ-Z3.2) - the same paragraph a maintainer used to hand-condense, now copied
 *  rather than rewritten. Fails loudly on an empty paragraph. Pure. */
export function changelogLeadParagraph(body) {
  const idx = body.search(/(^|\n)###\s/);
  const para = (idx === -1 ? body : body.slice(0, idx)).trim();
  if (!para) fail('CHANGELOG.md: section has no lead paragraph before its first ### subsection');
  return para;
}

/** The GitHub markdown heading-anchor CHANGELOG.md's own TOC-free headings resolve to:
 *  lowercase, strip everything but alphanumerics/hyphens/spaces, spaces to hyphens. For the
 *  fixed "[X.Y.Z] - YYYY-MM-DD" heading shape this reduces to: drop the version's dots, then
 *  "] - " between version and date becomes "---" (three space/hyphen/space characters, each
 *  individually mapped). Verified against the anchors already hand-written elsewhere in this
 *  repo (site/changelog.md, releases/index.md), e.g. v2.30.0 -> #2300---2026-07-04. Pure. */
export function changelogAnchor(version, date) {
  return `#${version.replace(/\./g, '')}---${date}`;
}

const RELEASE_TAG_URL = (version) => `https://github.com/product-on-purpose/pm-skills/releases/tag/v${version}`;
const CHANGELOG_BLOB_URL = (anchor) => `https://github.com/product-on-purpose/pm-skills/blob/main/CHANGELOG.md${anchor}`;

/** README recent-releases mirror (REQ-Z3.1): the top RECENT_RELEASES_COUNT sections as a
 *  compact table (version, date, theme + links), replacing both the old per-version
 *  <details> history and the second "Quick Release History" table (which folds into this
 *  one). Wrapped in count-exempt as a defense-in-depth layer (see the header comment); the
 *  theme text itself should never need it, since extractTheme takes only the leading bold
 *  run. Pure. */
export function renderLatestReleaseMirror(sections) {
  const rows = sections.map((s) => {
    const theme = extractTheme(s.body);
    const anchor = changelogAnchor(s.version, s.date);
    return `| [v${s.version}](${RELEASE_TAG_URL(s.version)}) | ${s.date} | ${theme} See [CHANGELOG](CHANGELOG.md${anchor}). |`;
  });
  return [
    '<!-- count-exempt:start -->',
    '',
    '| Version | Date | Highlights |',
    '| ------- | ---- | ---------- |',
    ...rows,
    '',
    'Full history: [CHANGELOG.md](CHANGELOG.md) or [all GitHub Releases](https://github.com/product-on-purpose/pm-skills/releases).',
    '',
    '<!-- count-exempt:end -->',
    '',
  ].join('\n');
}

/** The site changelog.md top mirror (REQ-Z3.2): the single newest CHANGELOG.md section,
 *  heading + lead paragraph VERBATIM (not condensed), plus the same "Full details..."
 *  trailer every older, still-authored entry below it already carries. Pure. */
export function renderSiteChangelogMirror(section) {
  const para = changelogLeadParagraph(section.body);
  const anchor = changelogAnchor(section.version, section.date);
  return [
    `## [${section.version}] - ${section.date}`,
    '',
    para,
    '',
    `Full details in root [\`CHANGELOG.md\`](${CHANGELOG_BLOB_URL(anchor)}) and [\`docs/releases/Release_v${section.version}.md\`](releases/Release_v${section.version}.md).`,
    '',
  ].join('\n');
}

/** The version in a site-changelog mirror block's leading "## [X.Y.Z] - date" heading, or
 *  null when the block carries no such heading (an empty first-run marker). Pure. */
export function siteMirrorVersion(block) {
  const m = /^##\s*\[(\d+\.\d+\.\d+)\]/m.exec(block);
  return m ? m[1] : null;
}

/** Regenerate the whole site changelog.md surface around its mirror marker. Splices the
 *  newest CHANGELOG.md section into the marker and, applying the same preserve-tail contract
 *  renderReleasesIndexTable uses, migrates the OUTGOING block (a now-superseded newest section
 *  still sitting in the marker) to just below the :end marker BEFORE overwriting it, so the
 *  authored history there never drops a release. Idempotent: when the marker already holds the
 *  newest section nothing migrates and this reduces to a plain re-splice. Pure (whole file
 *  text in and out). Unlike renderReleasesIndexTable, whose preserved tail lives INSIDE the
 *  marker, the changelog's authored history lives just BELOW the marker, so the outgoing
 *  section is prepended there rather than kept in place. */
export function renderSiteChangelogSurface(currentText, newestSection) {
  const s = currentText.indexOf(CHANGELOG_MIRROR_START);
  const e = currentText.indexOf(CHANGELOG_MIRROR_END);
  if (s === -1 || e === -1 || e < s) {
    fail(`site changelog.md: marker pair not found (${CHANGELOG_MIRROR_START} / ${CHANGELOG_MIRROR_END}); refusing to write`);
  }
  const head = currentText.slice(0, s + CHANGELOG_MIRROR_START.length);
  const outgoing = currentText.slice(s + CHANGELOG_MIRROR_START.length, e).trim();
  const afterEnd = currentText.slice(e); // opens with the :end marker, then the authored history
  const newBlock = renderSiteChangelogMirror(newestSection);
  const outgoingVersion = siteMirrorVersion(outgoing);
  if (outgoingVersion && outgoingVersion !== newestSection.version) {
    // Migrate the superseded newest section to just below the :end marker, ahead of the
    // authored history. `belowMarker` already opens with the "\n\n" that preceded the first
    // authored heading, so it supplies the separator after the migrated block.
    const belowMarker = afterEnd.slice(CHANGELOG_MIRROR_END.length);
    return `${head}\n${newBlock}${CHANGELOG_MIRROR_END}\n\n${outgoing}${belowMarker}`;
  }
  return `${head}\n${newBlock}${afterEnd}`;
}

// ---- releases/index.md top rows (REQ-Z3.3) ---------------------------------------------

const RELEASE_ROW_VERSION = /^\|\s*\[v(\d+\.\d+\.\d+)\]/;

/** Every existing data row of the releases/index.md table (opaque strings, in file order);
 *  the header and separator rows do not match RELEASE_ROW_VERSION so they are naturally
 *  excluded. Pure. */
export function parseReleaseIndexRows(tableText) {
  return tableText.split('\n').filter((l) => RELEASE_ROW_VERSION.test(l));
}

/** Read one release page's frontmatter `description` (site/.../releases/Release_vX.Y.Z.md) -
 *  the "highlight" REQ-Z3.3 asks the index row to carry. Fails loudly if the page or its
 *  description is missing, rather than emitting a blank cell. Impure (reads one file);
 *  injected as `rf` so the pure render/parse functions above stay unit-testable without it. */
export function readReleasePageDescription(repoRoot, version, rf = readFileSync) {
  const rel = join('site', 'src', 'content', 'docs', 'releases', `Release_v${version}.md`);
  const abs = join(repoRoot, rel);
  if (!existsSync(abs)) fail(`releases/index.md: ${rel} not found (needed to derive the index row)`);
  const text = rf(abs, 'utf8');
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!fm) fail(`${rel}: no frontmatter block found`);
  let obj;
  try { obj = yaml.load(fm[1]); } catch (e) { fail(`${rel}: frontmatter does not parse as YAML (${e.message})`); }
  const description = obj && obj.description;
  if (typeof description !== 'string' || !description) fail(`${rel}: frontmatter has no description (needed as the releases/index.md highlight)`);
  return description;
}

/** Rebuild the releases/index.md table: the top N sections rendered FRESH (version/date from
 *  CHANGELOG.md, highlight from that release's own page frontmatter), followed by every
 *  other existing row preserved VERBATIM from the file's own current state - the same
 *  regenerate-the-head/keep-the-tail shape `evalManifest` uses for the manifest description.
 *  `pageDescriptions` is a Map<version, description string>; `existingTableText` is the raw
 *  text currently between the markers (read from the file being regenerated). Pure. */
export function renderReleasesIndexTable(sections, pageDescriptions, existingTableText) {
  const freshVersions = new Set(sections.map((s) => s.version));
  const freshRows = sections.map((s) => {
    const desc = pageDescriptions.get(s.version);
    if (!desc) fail(`releases/index.md: no page description supplied for v${s.version}`);
    return `| [v${s.version}](Release_v${s.version}.md) | ${s.date} | ${desc} |`;
  });
  const keptRows = parseReleaseIndexRows(existingTableText).filter((row) => {
    const m = RELEASE_ROW_VERSION.exec(row);
    return !(m && freshVersions.has(m[1]));
  });
  return [
    '| Version | Date | Highlights |',
    '|---------|------|-----------|',
    ...freshRows,
    ...keptRows,
    '',
  ].join('\n');
}

// ---- CLI -----------------------------------------------------------------------------

function main() {
  const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
  const check = process.argv.slice(2).includes('--check');
  const manifestPath = join(repo, 'skill-manifest.json');
  if (!existsSync(manifestPath)) fail('skill-manifest.json not found; run: node scripts/gen-skill-manifest.mjs');
  const catalog = loadCatalog(readFileSync(manifestPath, 'utf8'));

  // --about mode (REQ-Z1.7): print the derived About string and nothing else. stdout
  // IS the interface (release-please.yml captures it into a repo PATCH), so none of
  // the status logging below runs on this path.
  if (process.argv.slice(2).includes('--about')) {
    process.stdout.write(`${renderAboutString(catalog)}\n`);
    return;
  }

  // CHANGELOG.md is the one source for all three release-notes mirrors (PR4, WS-Z3).
  const changelogText = readFileSync(join(repo, 'CHANGELOG.md'), 'utf8');
  const topSections = topChangelogSections(changelogText, RECENT_RELEASES_COUNT);

  let stale = 0;

  // Shared "splice a region, report, count staleness" step for every surface added
  // this stage (the README catalog regions above keep their own inline form; this is
  // new code serving new call sites, not a retrofit of already-shipped logic).
  const emit = (label, path, current, next) => {
    if (normalizeEol(current) === normalizeEol(next)) {
      if (!check) console.log(`${label} is current.`);
      return;
    }
    if (check) {
      console.error(`STALE  ${label} does not match its source. Run: node scripts/gen-derived-surfaces.mjs`);
      stale++;
      return;
    }
    writeFileSync(path, next);
    console.log(`${label} rewritten.`);
  };

  // README catalog regions. pluginVersion is read once here and reused below for the
  // compat-matrix "as of" stamp, so plugin.json is read exactly once per run.
  const pluginVersion = currentVersion(readFileSync(join(repo, '.claude-plugin/plugin.json'), 'utf8'));
  const readmePath = join(repo, 'README.md');
  const readmeText = readFileSync(readmePath, 'utf8');
  let next = readmeText;
  for (const r of README_REGIONS) next = splice(next, r.start, r.end, r.render(catalog));
  // README recent-releases mirror (REQ-Z3.1): folds in the same README write pass as the
  // catalog regions above, so README.md still gets exactly one read-modify-write.
  next = splice(next, LATEST_RELEASE_START, LATEST_RELEASE_END, renderLatestReleaseMirror(topSections));
  // README version badge + Current-version row (post-S1 fix, issue #136): same single
  // write pass, sourced from .claude-plugin/plugin.json rather than skill-manifest.json.
  next = splice(next, VERSION_BADGE_START, VERSION_BADGE_END, renderVersionBadge(pluginVersion));
  {
    const s = next.indexOf(VERSION_ROW_START);
    const e = next.indexOf(VERSION_ROW_END);
    if (s === -1 || e === -1 || e < s) fail('README.md: pmskills:version-row marker pair not found; refusing to write');
    const existingBlock = next.slice(s + VERSION_ROW_START.length, e);
    next = splice(next, VERSION_ROW_START, VERSION_ROW_END, renderVersionRowTable(existingBlock, pluginVersion));
  }
  if (normalizeEol(readmeText) !== normalizeEol(next)) {
    if (check) {
      console.error('STALE  README.md catalog blocks do not match the manifest. Run: node scripts/gen-derived-surfaces.mjs');
      stale++;
    } else {
      writeFileSync(readmePath, next);
      console.log('README.md catalog blocks rewritten.');
    }
  } else if (!check) {
    console.log('README.md catalog blocks are current.');
  }

  // Shared quickstart fragment: QUICKSTART.md + the site quickstart (REQ-Z2.3). One
  // fragment, one catalog, one loop over the two targets - never a second fragment.
  const fragmentPath = join(repo, 'scripts', 'data', 'quickstart-fragment.md');
  const fragmentText = readFileSync(fragmentPath, 'utf8');
  for (const t of QUICKSTART_TARGETS) {
    const p = join(repo, t.rel);
    const current = readFileSync(p, 'utf8');
    const block = renderQuickstartBody(fragmentText, catalog, t.target);
    const nextText = splice(current, QUICKSTART_START, QUICKSTART_END, block);
    emit(t.label, p, current, nextText);
  }

  // Sub-agent compatibility matrix (REQ-Z2.4/REQ-Z2.7): agents/*.md is the name
  // roster (skill-manifest.json only carries the count), cross-joined against the
  // per-client status data file; catalog.sub_agents is the redundant drift check.
  const compatPath = join(repo, 'site/src/content/docs/reference/sub-agent-compatibility.md');
  const compatDataPath = join(repo, 'scripts', 'data', 'sub-agent-compat.json');
  const compatData = JSON.parse(readFileSync(compatDataPath, 'utf8'));
  const agentIds = discoverAgentIds(join(repo, 'agents'));
  const compatRows = crossJoinSubAgents(agentIds, compatData, catalog.sub_agents);
  const compatCurrent = readFileSync(compatPath, 'utf8');
  const compatBlock = renderCompatMatrixBlock(compatData, compatRows, catalog.sub_agents, pluginVersion);
  const compatNext = splice(compatCurrent, COMPAT_START, COMPAT_END, compatBlock);
  emit('sub-agent-compatibility.md', compatPath, compatCurrent, compatNext);

  // Manifest description headlines.
  for (const spec of MANIFEST_SPECS) {
    const p = join(repo, spec.file);
    const raw = readFileSync(p, 'utf8');
    const value = spec.get(JSON.parse(raw));
    if (typeof value !== 'string') fail(`${spec.file}: owned description field is missing or not a string`);
    // C2: the authored tail. Evaluated BEFORE the headline branches below, because both
    // of them `continue` and the tail is independent of whether the counts drifted. Only
    // --check reports it as STALE and counts it toward the exit code, matching every
    // other STALE line here and the check-gated exit at the end of main(); write mode
    // warns instead, so it never prints a failure the process then ignores.
    const tail = evalManifestTail(value, pluginVersion);
    if (tail.stale) {
      const msg = `${spec.file} description tail opens on v${tail.lead}; the shipped version is v${pluginVersion}. This is authored prose the generator carries through verbatim: edit it by hand.`;
      if (check) { console.error(`STALE  ${msg}`); stale++; } else { console.warn(msg); }
    } else if (!check && tail.lead) {
      console.log(`${spec.file} description tail is current (v${tail.lead}).`);
    }
    const { stale: isStale, newValue } = evalManifest(spec.id, value, catalog);
    if (!isStale) {
      if (!check) console.log(`${spec.file} description headline is current.`);
      continue;
    }
    if (check) {
      console.error(`STALE  ${spec.file} description headline does not match the manifest counts. Run: node scripts/gen-derived-surfaces.mjs`);
      stale++;
      continue;
    }
    const oldLit = JSON.stringify(value);
    const newLit = JSON.stringify(newValue);
    if (raw.split(oldLit).length - 1 !== 1) {
      fail(`${spec.file}: description value literal not found exactly once; refusing to write`);
    }
    writeFileSync(p, raw.replace(oldLit, newLit));
    console.log(`${spec.file} description headline rewritten.`);
  }

  // Marketplace release pin (WS-6 item (b), issue #136): plugins[0].version and
  // plugins[0].source.ref follow plugin.json's version. Read AFTER the description loop
  // above so a same-run headline rewrite is not clobbered (both writers do targeted
  // literal swaps against the file's current bytes).
  const marketplacePath = join(repo, '.claude-plugin/marketplace.json');
  const marketplaceRaw = readFileSync(marketplacePath, 'utf8');
  const pin = evalMarketplacePin(marketplaceRaw, pluginVersion);
  emit('.claude-plugin/marketplace.json release pin (version + source.ref)', marketplacePath, marketplaceRaw, pin.newText);

  // Site changelog.md top mirror (REQ-Z3.2): the single newest CHANGELOG.md section,
  // verbatim lead paragraph, replacing the hand-condensed rewrite. The surface renderer
  // also migrates the outgoing (now-superseded) mirror section to just below the marker so
  // the authored history there is never dropped (preserve-tail contract, panel P1 finding).
  const siteChangelogPath = join(repo, 'site/src/content/docs/changelog.md');
  const siteChangelogCurrent = readFileSync(siteChangelogPath, 'utf8');
  const siteChangelogNext = renderSiteChangelogSurface(siteChangelogCurrent, topSections[0]);
  emit('site changelog.md top mirror', siteChangelogPath, siteChangelogCurrent, siteChangelogNext);

  // releases/index.md top rows (REQ-Z3.3): fresh top rows + every other row preserved
  // verbatim from the file's own current state (read BEFORE the splice, same
  // self-referential "keep the tail" shape as the manifest description above).
  const releasesIndexPath = join(repo, 'site/src/content/docs/releases/index.md');
  const releasesIndexCurrent = readFileSync(releasesIndexPath, 'utf8');
  const riStart = releasesIndexCurrent.indexOf(RELEASES_INDEX_START);
  const riEnd = releasesIndexCurrent.indexOf(RELEASES_INDEX_END);
  if (riStart === -1 || riEnd === -1 || riEnd < riStart) {
    fail('site/.../releases/index.md: marker pair not found; refusing to write');
  }
  const existingTableText = releasesIndexCurrent.slice(riStart + RELEASES_INDEX_START.length, riEnd);
  const pageDescriptions = new Map(topSections.map((s) => [s.version, readReleasePageDescription(repo, s.version)]));
  const releasesIndexNext = splice(releasesIndexCurrent, RELEASES_INDEX_START, RELEASES_INDEX_END, renderReleasesIndexTable(topSections, pageDescriptions, existingTableText));
  emit('releases/index.md top rows', releasesIndexPath, releasesIndexCurrent, releasesIndexNext);

  if (check) {
    if (stale) {
      console.error(`\ngen-derived-surfaces: ${stale} stale surface(s).`);
      process.exit(1);
    }
    console.log('gen-derived-surfaces: all derived surfaces are current.');
  }
}

// CLI guard: only run when executed directly, never when imported by the test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
