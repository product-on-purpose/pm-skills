---
slug: releases/Release_v2.36.1
title: Release v2.36.1
description: Removes the plugin's agent-skills-toolkit quality tier. Skills behave the same.
---

This patch release removes the plugin's quality tier. Skills behave the same.

**Patch release, 2026-12-25.** It is v2.36.0 with this one change. The catalog is unchanged: 68 skills (30 phase + 11 foundation + 12 utility + 15 tool) and 6 sub-agents.

## Getting it

```bash
claude plugin marketplace update product-on-purpose
claude plugin update pm-skills
```

Run both commands. The plugin update alone cannot see a registry it has not re-fetched.

## What was removed

agent-skills-toolkit is a separate tool that checks the plugin's structure. It is retiring its Bronze, Silver and Gold tiers. `library.json` no longer declares a quality tier for this plugin, and it now names Standard 0.18.

## What is still checked

The plugin passes the agent-skills-toolkit core rules. A new `askit.config.json` keeps the core rule U4 as an error, where the default is a warning: a skill's `name` must equal its folder name.

This repository's CI does not run the toolkit, so that check is run by hand. The repository's own CI checks are the same as before.

## Skills behave the same

No skill, command, sub-agent or hook changed. You do not need to change how you use the plugin.

## More

- [Full changelog](https://github.com/product-on-purpose/pm-skills/blob/main/CHANGELOG.md) for every version
