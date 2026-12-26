# v2.36.1 Release Plan

**Status:** **SHIPPED 2026-12-25** (annotated tag `v2.36.1` at `2e278cc9`, on the branch `release/v2.36.1`). Users get it once the `agent-plugins` registry is re-pinned.
**Owner:** Maintainers.
**Type:** PATCH. It removes the plugin's quality tier and changes nothing that a user runs.
**Previous:** v2.36.0 SHIPPED 2026-12-10 (plan at [`../v2.36.0/plan_v2.36.0.md`](../v2.36.0/plan_v2.36.0.md)).
**Next:** [`../v2.37.0/plan_v2.37.0.md`](../v2.37.0/plan_v2.37.0.md).

---

## Why

agent-skills-toolkit is the separate tool that checks this plugin's structure. It is retiring its Bronze, Silver and Gold tiers, so `library.json` stops declaring one.

## Scope ruling (2026-12-25)

**The maintainer chose to build this patch from v2.36.0 plus only the tier removal.** `main` also holds the PowerPoint generator ([#380](https://github.com/product-on-purpose/pm-skills/pull/380)) and the Codex manifest icons ([#379](https://github.com/product-on-purpose/pm-skills/pull/379)). Those changes wait for v2.37.0.

So the tag sits on the branch `release/v2.36.1`. Earlier releases were tagged on `main`; the runbook also allows a designated release branch. The pull request that adds this file records the same release on `main`.

This release departs from the runbook in three places: the `pm-skill-auditor` audit was not run (G0), GitHub CI did not run on the release commit before the tag (G2.5), and the release-please manifest stays at 2.36.0 (G4).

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
| G1, adversarial review | Two independent reviews of the release commit, one by Codex and one by a second Claude agent. The second said "ship" and found nothing wrong on the release branch. Codex said "needs attention" with two findings. The changelog on `main` lacked this release, which the pull request with this file closes. The release ZIP omits `askit.config.json`, which is deferred to v2.37.0 because only the toolkit reads that file |
| G2.5, CI | GitHub runs the `validate` jobs only for `main`. Every step of `validation.yml` and `validate-plugin.yml` was run locally on the release commit instead. Two advisory steps fail, with the same output as on v2.36.0. CodeQL did not run on this commit |
| G4, install | `claude plugin install` by the release commit works, tested before the tag was made |
| G4, release-please manifest | Stays at 2.36.0 on purpose. The v2.36.1 commit is not on `main`, so 2.36.1 would make release-please list hundreds of old commits as new. Set it at the next release that is tagged on `main` |
