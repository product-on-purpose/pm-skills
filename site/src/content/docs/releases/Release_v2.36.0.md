---
slug: releases/Release_v2.36.0
title: Release v2.36.0
description: Community contributions, release ZIP links that work, and output contracts a machine can check for three skills.
---

The three releases before this one were inward-facing. This one faces outward: three outside contributors land work, and anyone who installs from the release ZIP now gets working links.

:::note[Quick facts]
**Tagged 2026-12-09.** Additive MINOR.
**Catalog unchanged:** 68 skills (30 phase + 11 foundation + 12 utility + 15 tool), 6 sub-agents.
**Changed:** 5 skills, four minor and one patch. The sample library is 205 samples across 63 skills.
**New:** output schemas for `deliver-prd`, `foundation-okr-writer` and `measure-experiment-design`, and the `pm-lint` checker.
:::

## Getting it

```bash
claude plugin marketplace update product-on-purpose
claude plugin update pm-skills
```

Run both commands. The plugin update alone cannot see a registry it has not re-fetched. Full instructions, including the file-based install, are in [Updating pm-skills](../guides/updating-pm-skills.md).

---

## Community contributions

Three people outside the project contributed to this release.

- **@JuampiHernandez** added an optional path to `discover-competitive-analysis` 2.3.0. Many pricing and feature pages load their plans with JavaScript, so a plain page fetch returns an empty shell. In step 2 (Gather Intelligence), the skill now uses a scraper that renders JavaScript, such as Firecrawl /scrape, when one is available. Otherwise it falls back to the built-in web tools or a page you paste.
- **@masyarakatai** contributed a `deliver-prd` sample that fills in the `AI Behavior and Evaluation` section, on the Workbench thread.
- **@nilesh271080-hash** contributed a `deliver-prd` sample that fills in the `Agent Execution Contract` section, on the Brainshelf thread.

The two samples show both conditional AI sections of `deliver-prd` in use for the first time. Browse them in the [sample library](../samples/).

## Release ZIP links now work

The release ZIP does not contain the docs site. Until now, the skills inside it carried relative links into that missing folder, so those links were dead for anyone who installed from the ZIP. v2.35.0 recorded this as a known limit.

The build now rewrites each of those links to its page on the published docs site, and links to repository-only files to their GitHub source. Before any upload, the release workflows unpack the exact archive and check it. Both plugin manifests must be present and match the version, internal planning docs must be absent, and every remaining relative Markdown link must resolve inside the archive.

## Output contracts a machine can check

Three skills now ship a JSON Schema for their output, at `references/output.schema.json`:

- `deliver-prd` 3.2.0
- `foundation-okr-writer` 1.2.0
- `measure-experiment-design` 2.2.0

A schema lists the sections a finished artifact must have. The new `scripts/pm-lint.mjs` reads a saved artifact, maps its Markdown to those sections, and reports any that are missing. Adopting the schemas is opt-in. No skill's instructions, template or prose contract changed.

**Known limits.** pm-lint reads Markdown line by line rather than parsing it. Three rare layouts can produce a false finding: a comment that opens on the Output heading line and closes after it, an inline code span that wraps across two lines, and very long, backslash-heavy frontmatter. A proper Markdown parser is planned to replace the scanner.

## Smaller changes

- **Project memory validator.** `scripts/check-memory-state.mjs` checks the shape of your `.claude/pm-skills.local.md` state file. It also reports wherever the shipped hook would read a key differently from the YAML. Nothing enforces write discipline at runtime yet. See [Hooks and project memory](../concepts/hooks.md).
- **Docs-site homepage.** The "Skills by Phase" diagram is now readable: a six-step phase flow plus a table that links each skill to its page. Relative links on the homepage, including the nine phase cards, now open the site page instead of GitHub.
- **`utility-mermaid-diagrams` 1.1.1.** The template's draft diagram now renders instead of showing an empty box.
- **Dependencies.** The docs site moves to mermaid 12 and dompurify 3.5.1, which clears three Dependabot alerts.

## If you are upgrading

Nothing breaks. The new schemas and checkers are opt-in, and no command, skill name or count changed. If you install from the ZIP, download the new one to get the working links.

---

## More

- [Full changelog](../changelog.md) for every version
- [All releases](./)

*If something here is wrong or unhelpful, [open an issue](https://github.com/product-on-purpose/pm-skills/issues/new).*
