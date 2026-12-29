---
title: Privacy
description: "Privacy policy for pm-skills: the project collects no user data. What runs and is saved on your computer, and which skills may use the network."
---

**PM-Skills** is an open-source collection of product management skill files for AI agents.

## Data Collection

**The PM-Skills project does not collect, receive or store any of your data.** There is no analytics or telemetry in the plugin, no PM-Skills server, and no account to create. The maintainers cannot see what you do with the skills.

The skills are instructions for an AI agent that you run. The rest of this page explains what that agent, the plugin's own scripts and other companies' tools can do with your data.

## What Runs on Your Computer

Most of PM-Skills is Markdown that your AI agent reads. Three parts are small Node.js scripts, and none of these three uses the network.

| Part | When it runs | What it reads and writes |
|---|---|---|
| Phase router hook (Claude Code only) | When a session starts. **On by default** | Reads the git branch name, the file names in your project folder and `.claude/pm-skills.local.md`. Adds a short note to your session. Writes nothing |
| Guardrails hook (Claude Code only) | Before the agent writes a file. **Does nothing until you turn it on** | Checks the text that is about to be written. Writes nothing |
| `utility-slideshow-creator` script | When you ask for a presentation | Reads the slide specification. Writes one .pptx file to a folder in your project |

To turn the phase router off, put `phase_router: off` in `.claude/pm-skills.local.md`. The [hooks page](../concepts/hooks.md) shows the format.

The repository also holds scripts that the maintainers use to check and release it. They run only if you, or an agent you ask to do maintenance work, start them.

## What Is Saved on Your Computer

- **Documents.** Your agent can save the documents that a skill produces, in your project.
- **Project memory (optional).** Some skills can add a short note about your project to `.claude/pm-skills.local.md`. They ask first, unless you set `memory_auto_append: true`. You can edit or delete the file at any time.

These files stay on your computer unless you share them.

## When Your Agent May Use the Network

A few skills ask your agent to look something up or contact another service. The agent uses its own tools, under the permissions you give it.

| Skill | What it may contact |
|---|---|
| `discover-competitive-analysis` | Websites about the competitors and products you name. It can use a scraping service such as Firecrawl or Apify if you have one set up |
| `discover-market-sizing` | Websites with market data |
| `utility-update-pm-skills` | GitHub, to check for a new release and download it |
| `utility-mermaid-diagrams` | It suggests testing a diagram on a website, mermaid.live. You can use a local viewer instead |
| `utility-pm-release-conductor` | GitHub. It is for this project's maintainers, and pushes a release only after they confirm |

The services that your agent contacts can see those requests, including the search terms. An agent can also decide to use its tools during any other skill, so check its permission requests.

`utility-pm-changelog-curator` reads your project's git history, which includes commit messages. It does not send that history anywhere itself.

## Other Companies' Tools

- **Your AI provider** processes your prompts, your files that the agent reads, and the skill text. Its own privacy terms apply.
- **The skills CLI** (`npx skills add`) is a separate tool that sends anonymous usage data to its maker. To stop that, set `DISABLE_TELEMETRY=1` before you run it.
- **GitHub** hosts the plugin, the releases and the documentation site, and sees normal web requests when you use them.

## Companion MCP Server

The optional companion package [pm-skills-mcp](https://github.com/product-on-purpose/pm-skills-mcp) runs as a local MCP server. It reads skill files from the local filesystem and serves them to MCP clients over a local connection. It does not make external network requests or collect user data.

## License

PM-Skills is licensed under [Apache 2.0](https://github.com/product-on-purpose/pm-skills/blob/main/LICENSE). See the license file for full terms.

## Contact

For privacy questions, open an issue at [github.com/product-on-purpose/pm-skills/issues](https://github.com/product-on-purpose/pm-skills/issues).
