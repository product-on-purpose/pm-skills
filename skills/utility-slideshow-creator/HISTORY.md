# utility-slideshow-creator - Version History

| Version | Date | Release | Effort | Type | Summary |
|---------|------|---------|--------|------|---------|
| 1.1.0 | 2026-12-24 | v2.37.0 | - | minor | Ships the generator the skill always described: `scripts/generate-deck.mjs` turns the JSON spec into a .pptx file. The PDF script that never existed is no longer mentioned. |
| 1.0.1 | 2026-06-10 | v2.26.0 | F-12-batch-0 | patch | Description rewrite removing the phantom utility-slideshow-themer reference (2026-06-09 audit, v2.26.0 Batch 0) |
| 1.0.0 | 2026-04-08 | - | - | baseline | Prior published version |

## 1.1.0 (2026-12-24)

Versions 1.0.0 and 1.0.1 told Claude to run `scripts/generate-deck.js` and `scripts/export-pdf.mjs`. Neither file was ever published, so the skill could write a deck spec but could not make a presentation.

- Added `scripts/generate-deck.mjs`. It draws all 18 slide types in both variants, checks the spec first, and names each problem by slide and field. It needs Node.js 18 or later, installs nothing, and does not use the network.
- The instructions now call the script from the skill's own folder, because an installed skill does not live in the user's project. They also say what to do when the script cannot run.
- Removed the PDF export instructions. PowerPoint, Google Slides and LibreOffice export PDF themselves.
- The default font is Arial instead of Lexend Deca, which most computers do not have. `--font` changes it.
- A `closing` slide with no tagline shows the deck title instead of an empty slide.
- `references/platform-rules.md` now documents the script options, theme colors and tested programs. It no longer describes pptxgenjs, which the skill does not use.

- The generator sets item limits that were not written down before: 6 items in each `two_col` column, 5 bullets in each `three_card` card, 6 `bullets`, and 8 columns by 12 rows in a `table`. A deck spec with more items gets an error that names the slide.

## 1.0.1 (2026-06-10)

Description-only patch (F-12 Batch 0, from the 2026-06-09 repo audit): removed the promise of custom themes via utility-slideshow-themer, a skill that has never existed; the references document theme tokens on the default theme only. No body, template, or behavior changes.

## 1.0.0 (2026-04-08)

Baseline row for the prior published version; see git history for its changes.
