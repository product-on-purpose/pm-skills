# Platform Rules

How to run the generator, what it produces, and where the result has been checked.

## Running the Generator

`scripts/generate-deck.mjs` is in the skill's own folder. Call it by its full path, from any folder:

```bash
node "<skill-folder>/scripts/generate-deck.mjs" deck-spec.json
```

| Option | Effect |
|---|---|
| `--output <dir>` | Folder for the .pptx file. Default: `output-slideshow-creator/` in the current folder |
| `--font <name>` | Font for the whole deck. Default: Arial |
| `--force` | Replace a file that already exists. Without it, the script stops instead |
| `--check` | Check the spec and write nothing |

| Exit code | Meaning |
|---|---|
| 0 | The file was written, or the spec is valid with `--check` |
| 1 | The spec is not valid. Every problem is listed by slide and field |
| 2 | Wrong options, an unreadable or existing file, or a folder that cannot be written |

**Requirements:** Node.js 18 or later. There are no packages to install, and the script does not use the network.

## Output Format

- **File format:** .pptx (Office Open XML Presentation)
- **Slide size:** 16:9, 10 x 5.625 inches
- **File name:** from `outputFileName` in the spec, or the title in lowercase with hyphens, or `deck.pptx`
- **Editable:** text, shapes and tables are normal PowerPoint objects, not pictures

The output folder is a working folder. If the project uses git and the deck should not be committed, add `output-slideshow-creator/` to `.gitignore`.

## Theme

| Token | Hex | Typical use |
|---|---|---|
| `primaryDark` | 0F172A | Title and closing backgrounds, headings on light slides |
| `primary` | 1E293B | Dark slide backgrounds |
| `accent` | 2563EB | Bullets, markers, highlight boxes |
| `secondary` | 0891B2 | Stat cards |
| `tertiary` | 7C3AED | Third card color |
| `warm` | F97316 | Fourth card color, attention |
| `muted` | 94A3B8 | Quiet text, "before" values in a comparison |

Text on a colored card is white or near-black, whichever is easier to read on that color.

## Color Rules

1. **Never use `#`.** Write `"2563EB"`, not `"#2563EB"`.
2. **Never add opacity to a hex value.** Eight-character hex such as `"00000020"` is refused.

## Fonts

A .pptx file names its font but does not contain it. If the font is missing on the computer that opens the deck, that program picks another one, and the result can look wrong. Arial is the default because almost every computer has it. Pass `--font` only for a font that everyone who opens the deck has.

## PDF

The skill does not make PDF files. Export the deck from the program that opens it:

- **PowerPoint:** File > Export, or Save As PDF
- **Google Slides:** File > Download > PDF Document
- **LibreOffice:** `soffice --headless --convert-to pdf deck.pptx`

## Compatibility

| Program | Status |
|---|---|
| PowerPoint for Windows | Checked: all 18 types, both variants, text at the maximum lengths |
| LibreOffice Impress | Checked: opens and exports to PDF |
| Google Slides, Keynote | Not checked. The deck uses only features that usually convert well |

Those features are solid color fills, simple shapes, text boxes, tables and speaker notes. The theme has no gradients, transparency, shadows, SmartArt or embedded charts, because these often change when another program opens the file.
