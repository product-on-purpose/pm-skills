# v2.36.1 Release Plan

**Status:** READY TO TAG 2026-12-25.
**Owner:** Maintainers.
**Type:** PATCH. It removes the plugin's quality tier and changes nothing that a user runs.
**Previous:** v2.36.0 SHIPPED 2026-12-10 (plan at [`../v2.36.0/plan_v2.36.0.md`](../v2.36.0/plan_v2.36.0.md)).
**Next:** [`../v2.37.0/plan_v2.37.0.md`](../v2.37.0/plan_v2.37.0.md).

---

## Why

agent-skills-toolkit is the separate tool that checks this plugin's structure. It is retiring its Bronze, Silver and Gold tiers, so `library.json` stops declaring one.

## Scope ruling (2026-12-25)

**The maintainer chose to build this patch from v2.36.0 plus only the tier removal.** `main` also holds the PowerPoint generator ([#380](https://github.com/product-on-purpose/pm-skills/pull/380)) and the Codex manifest icons ([#379](https://github.com/product-on-purpose/pm-skills/pull/379)). Those changes wait for v2.37.0.

So the tag sits on the branch `release/v2.36.1` and not on `main`. This is the one departure from the runbook, whose G3 step tags a commit on `main`. The pull request that adds this file records the same release on `main`.

## What changes

- `library.json` declares no tier and names Standard 0.18.
- A new `askit.config.json` keeps U4 (a skill's `name` equals its folder name) as an error.
- The version strings, the changelog, the release page and the generated pages name v2.36.1.

No skill, command, sub-agent or hook changes.

## Gates

| Gate | Result |
|---|---|
| G0, pre-tag checks | `scripts/pre-tag-validate.ps1` passes on the release branch and on this branch |
| G0, audit by `pm-skill-auditor` | Not run. No skill, sub-agent or command changed since v2.36.0 |
| G1, adversarial review | @@REVIEW@@ |
| G2.5, CI | GitHub runs the `validate` jobs only for `main`. Every step of the two pull request workflows was run locally on the release commit instead. Two advisory steps fail, with the same output as on v2.36.0 |
