---
title: Platforms
description: "Which AI platforms support pm-skills and how: plugin marketplace for Claude Code, Claude.ai, and Codex, npx skills add, sync helper, and direct file-based install. Includes per-platform compatibility notes and version pinning."
---

PM-Skills works across the AI agent ecosystem. This page covers every supported platform with step-by-step setup instructions. For the README's quick-start summary, see [README.md](../../README.md#getting-started).

> **Using the pm-skills sub-agents on a non-Claude client?** 5 of the 6 sub-agents ship with dispatch skills (`skills/utility-pm-{role}/`) for cross-client access; the sixth, `pm-skill-router`, is an internal tooling instrument with no dispatch skill and is not invoked by users (see the compatibility matrix). Native `@`-mention registration is live on Claude Code; the dispatch mechanism is validated on Codex CLI; Cursor / Windsurf / Copilot CLI / Gemini CLI remain experimental. See the canonical [Sub-Agent Compatibility Matrix](../reference/sub-agent-compatibility.md) for per-client status before invoking pm-critic, pm-skill-auditor, pm-changelog-curator, pm-release-conductor, or pm-workflow-orchestrator on a non-Claude platform.

## Quick reference

| Platform | Native? | Recommended path |
|---|---|---|
| [Claude Code](#claude-code) | Yes | Plugin marketplace |
| [Claude.ai / Claude Desktop](#claudeai--claude-desktop) | Yes | Plugin marketplace, or plugin ZIP upload |
| [Codex](#codex) | Yes | Plugin marketplace |
| [Cursor](#cursor) | Yes | Git clone (AGENTS.md auto-discovery) |
| [Windsurf](#windsurf) | Yes | Git clone (AGENTS.md auto-discovery) |
| [Gemini CLI](#gemini-cli) | Yes | Git clone (AGENTS.md auto-discovery) |
| [GitHub Copilot](#github-copilot) | Yes | Git clone (AGENTS.md auto-discovery) |
| [VS Code (Cline / Continue)](#vs-code-cline--continue) | Yes | Git clone + extension |
| [OpenCode](#opencode) | Yes | Git clone + skill source config |
| [Any MCP client](#any-mcp-client) | Universal | pm-skills-mcp (maintenance mode) |
| [ChatGPT / other LLMs](#chatgpt--other-llms) | Depends on account | Plugin ZIP where ChatGPT offers it, otherwise copy skill content into prompt |

---

## Claude Code

Two install paths, depending on your Claude Code version.

### Modern Claude Code: plugin marketplace (recommended)

```
/plugin marketplace add product-on-purpose/agent-plugins
/plugin install pm-skills@product-on-purpose
```

> Already installed via the old `pm-skills-marketplace`? It keeps working - no action needed. To move to the new home, see the [v2.21.0 release notes](../releases/Release_v2.21.0.md).

After install, all 68 skills resolve from any directory. Slash commands like `/pm-skills:deliver-prd`, `/pm-skills:define-opportunity-tree`, `/pm-skills:foundation-okr-writer`, `/agenda` work immediately. Verify with `/plugin list`.

To track a local working copy instead of the published version (for forkers and contributors):

```
/plugin marketplace add /path/to/your/local/pm-skills
/plugin install pm-skills@pm-skills-marketplace
```

### Cross-agent path: skills CLI

```bash
npx skills add product-on-purpose/pm-skills
```

Installs all 68 skills into Claude Code's default skills directory. No clone, no sync. Works identically across most agents (see [Cursor](#cursor), [Copilot](#github-copilot), [Cline](#vs-code-cline--continue)).

### Older clients: manifest-direct fallback

For Claude clients that do not support the marketplace flow:

1. Clone the repo or extract the release ZIP.
2. During plugin setup, select the manifest at `.claude-plugin/plugin.json`.
3. Complete install in your client; reload if prompted.

```bash
git clone https://github.com/product-on-purpose/pm-skills.git
cd pm-skills
# Then point your client to: .claude-plugin/plugin.json
```

### After install

Test with a real skill:

```
/pm-skills:deliver-prd "Search feature for our e-commerce platform"
```

You should see a complete PRD with problem statement, success metrics, user stories, scope, and technical considerations.

---

## Claude.ai / Claude Desktop

Claude.ai and Claude Desktop install plugins directly, so pm-skills loads as real skills. Menu names change between versions; if a label below does not match your screen, follow Anthropic's [plugin guide](https://claude.com/docs/plugins/overview).

**Before you start:** skills need code execution. Check that **Code execution and file creation** is on under **Settings > Capabilities**. On a Team or Enterprise plan, an owner may also need to allow members to add plugins.

### Option A: add the marketplace (recommended)

1. Open [claude.ai/customize/plugins](https://claude.ai/customize/plugins). In Claude Desktop, open **Plugins** from the sidebar, or **Customize > Plugins**.
2. Select **Add > Add marketplace**, and choose to add from a repository if asked.
3. Enter `product-on-purpose/agent-plugins`.
4. Find **pm-skills** in the list and add it.

### Option B: upload the plugin ZIP

1. Download `pm-skills-vX.Y.Z.zip` from the [latest release](https://github.com/product-on-purpose/pm-skills/releases/latest). Do not unzip it.
2. On the same plugins page, select **Add > Upload plugin** and choose the ZIP.

An uploaded copy does not update itself. Upload the new ZIP when you want a newer release.

### After install

Ask by name: "Use the deliver-prd skill to create requirements for [your topic]."

Skills load in chat, and slash commands load there as skills. Anthropic documents that sub-agents and hooks do not run in regular chat, so use Claude Code or Cowork if you need those.

### If your account cannot add plugins

Upload a skill's `SKILL.md`, `references/TEMPLATE.md`, and `references/EXAMPLE.md` to a Project's files, then ask Claude to follow them. Claude reads them as reference documents, so it will not pick skills automatically. Uploading the whole release ZIP to Project files is not a documented way to install skills.

---

## Codex

Codex installs pm-skills from the same marketplace as Claude Code. Run these in your terminal:

```bash
codex plugin marketplace add product-on-purpose/agent-plugins
codex plugin add pm-skills@product-on-purpose
```

Start a new Codex session, then type `$` and pick a skill such as `pm-skills:deliver-prd`, or describe the task and name the skill. Confirm the install with `codex plugin list`.

To move to a newer release, refresh the marketplace and add the plugin again:

```bash
codex plugin marketplace upgrade product-on-purpose
codex plugin add pm-skills@product-on-purpose
```

### Codex IDE extension

OpenAI documents that the IDE extension does not support plugins. Install the skills into your project instead:

```bash
npx skills add product-on-purpose/pm-skills --agent codex
```

This writes to `.agents/skills/`, which Codex reads. See OpenAI's [plugin guide](https://learn.chatgpt.com/docs/plugins) for more.

---

## Cursor

Cursor auto-discovers PM-Skills via `AGENTS.md` once the repo is in your workspace.

```bash
# Clone into your project workspace
git clone https://github.com/product-on-purpose/pm-skills.git

# Or add as a git submodule (recommended for team use)
git submodule add https://github.com/product-on-purpose/pm-skills.git
```

Open Cursor with the workspace that includes `pm-skills`. Cursor's AI assistant will discover all 68 skills via `AGENTS.md`. Invoke by name:

> "Use the hypothesis skill to test my assumption about checkout abandonment."
> "Use the opportunity-tree skill for our Q3 retention initiative."

For programmatic access, you can also configure pm-skills-mcp; see [Any MCP client](#any-mcp-client).

---

## Windsurf

Same pattern as Cursor. Windsurf auto-discovers via `AGENTS.md`.

```bash
git clone https://github.com/product-on-purpose/pm-skills.git
```

Open the folder in Windsurf. The AI assistant discovers and can invoke all 68 skills. No sync helper needed; Windsurf reads `AGENTS.md` directly.

---

## Gemini CLI

Same pattern as Cursor and Windsurf. Gemini CLI auto-discovers PM-Skills via `AGENTS.md` once the repo is in your workspace.

```bash
git clone https://github.com/product-on-purpose/pm-skills.git
```

Open Gemini CLI in the folder that includes `pm-skills`. Gemini discovers and can invoke all 68 skills via `AGENTS.md`. Invoke by name:

> "Use the hypothesis skill to test my assumption about checkout abandonment."

For programmatic access, you can also configure pm-skills-mcp; see [Any MCP client](#any-mcp-client).

---

## GitHub Copilot

Copilot Chat auto-discovers PM-Skills via `AGENTS.md` when the repo is in your workspace.

```bash
# Clone into your project
git clone https://github.com/product-on-purpose/pm-skills.git

# Or add as a submodule
git submodule add https://github.com/product-on-purpose/pm-skills.git
```

### Setup checklist

1. Open a workspace that includes `pm-skills` (repo root or submodule).
2. Use Copilot Chat in agent or workspace context.
3. Invoke skills by name in chat: `Use the hypothesis skill for checkout abandonment.`

Copilot will read the skill, follow the template, and produce structured output.

---

## VS Code (Cline / Continue)

PM-Skills works with the [Cline](https://github.com/cline/cline) and [Continue](https://github.com/continuedev/continue) extensions.

### With Cline or Continue

1. Install the extension in VS Code.
2. Clone PM-Skills into your workspace:

    ```bash
    git clone https://github.com/product-on-purpose/pm-skills.git
    ```

3. The extension will discover skills via `AGENTS.md`.
4. In the extension chat: "Use the hypothesis skill to test my assumption about [your topic]."

### Manual approach (any VS Code AI extension)

1. Open any `SKILL.md` file from `skills/{phase-skill}/` (for example `skills/deliver-prd/SKILL.md`).
2. Copy the content into your AI chat.
3. Ask: "Follow these instructions to create a PRD for [your topic]."

---

## OpenCode

OpenCode loads PM-Skills directly from the repository.

```bash
git clone https://github.com/product-on-purpose/pm-skills.git
cd pm-skills
```

### Setup checklist

1. Configure OpenCode to use this folder as a skills source.
2. If your OpenCode flow expects `.claude/skills/`, run the sync helper once:

    ```bash
    ./scripts/sync-claude.sh    # macOS / Linux
    .\scripts\sync-claude.ps1   # Windows
    ```

3. Invoke skills by name: "Use the prd skill to create requirements for [your topic]."

---

## Any MCP client

For [MCP-compatible clients](https://modelcontextprotocol.io) (Claude Desktop, Cursor with MCP enabled, custom MCP setups), use the [pm-skills-mcp](https://github.com/product-on-purpose/pm-skills-mcp) companion server.

> **MCP server is in [maintenance mode](../guides/mcp-integration.md)** as of 2026-05-04. The catalog is frozen at the v2.9.2 build. New users on most platforms are better served by the file-based paths above. Use MCP only if your tooling specifically requires the protocol.

### Configuration

Add to your MCP client config (typically `claude_desktop_config.json` or your client's equivalent):

```json
{
  "mcpServers": {
    "pm-skills": {
      "command": "npx",
      "args": ["pm-skills-mcp"]
    }
  }
}
```

After restart, the MCP server's embedded catalog becomes available as programmatic MCP tools. The pm-skills-mcp catalog is frozen at the v2.9.2 build's 40-skill embedded set (plus 11 workflow tools and 8 server-utility tools, 59 tools total) per the 2026-05-04 maintenance-mode decision. The current pm-skills file-based catalog is 68 skills; the new v2.15.0 Foundation Sprint and Design Sprint families are NOT embedded in MCP, and the file-based install path is required for parity with the full current catalog. Some utility skills (for example `update-pm-skills`) are designed for file-system contexts and have reduced applicability via MCP transport.

See the [pm-skills-mcp README](https://github.com/product-on-purpose/pm-skills-mcp#getting-started) for client-specific setup details.

---

## ChatGPT / other LLMs

### ChatGPT: import the plugin ZIP

ChatGPT on the web can import a plugin ZIP, but OpenAI shows the option only to some accounts. Managed workspaces also need upload permission.

1. Download `pm-skills-vX.Y.Z.zip` from the [latest release](https://github.com/product-on-purpose/pm-skills/releases/latest). Do not unzip it.
2. In ChatGPT on the web, open **Plugins** and select **Add ZIP file**.
3. Choose the ZIP. Start a chat, type `@`, and pick the plugin.

If you do not see **Add ZIP file**, your account does not have it yet, so use the copy-paste method below. An imported copy does not update itself. OpenAI's [plugin article](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt-and-codex) has the current rules.

Installing pm-skills in Codex does not add it to ChatGPT on the web; set up each one separately.

### Any LLM: copy and paste

This works in every ChatGPT plan and in any other LLM.

1. Open the skill you need on GitHub. For a PRD, that is [`skills/deliver-prd/SKILL.md`](https://github.com/product-on-purpose/pm-skills/blob/main/skills/deliver-prd/SKILL.md).
2. Copy the full content into your conversation.
3. Ask: "Follow these instructions to create a PRD for [your topic]."

The skill content is self-instructing: it tells the LLM what to do, what shape to produce, and what quality bar to meet. The model does not need to be skill-aware.

For higher-quality output, also paste the matching `references/TEMPLATE.md` and `references/EXAMPLE.md` so the LLM has a structure and a worked example to mirror.

---

## Troubleshooting

### Slash commands don't appear after install

- **Claude Code**: run `/plugin list` to confirm pm-skills is installed. If not, re-run the install command. If yes, run `/reload-plugins` or restart the session.
- **skills CLI install**: confirm skills landed in your agent's default skills directory; the CLI prints the path on completion.
- **Git clone install**: ensure your agent reads `AGENTS.md` (Cursor, Copilot, Windsurf, Gemini CLI do automatically when the repo is in workspace).

### "Plugin install path failed" errors

If you see schema errors during `/plugin marketplace add`, you are likely on a pre-v2.13.1 cached version. Pull the latest:

```bash
git -C /path/to/pm-skills pull
/plugin marketplace remove pm-skills-marketplace
/plugin marketplace add product-on-purpose/agent-plugins
/plugin install pm-skills@product-on-purpose
```

### Codex on Windows: "Filename too long"

Git for Windows can stop at long paths, and some files in this repository have long names. If `codex plugin add` fails with this message, turn on long paths and run it again:

```bash
git config --global core.longpaths true
```

### Skill output quality is low

The skill is reading the right `SKILL.md`, but the example may not be loading. Confirm `references/EXAMPLE.md` exists at `skills/{phase-skill}/references/EXAMPLE.md`. If your install path skipped the references folder, re-install or clone the repo for full coverage.

### MCP server connection issues

See [pm-skills-mcp](https://github.com/product-on-purpose/pm-skills-mcp) for client-specific troubleshooting. The MCP server is in maintenance mode; if you need a feature that ships in newer file-based versions but not in v2.9.2, use one of the file-based install paths above.

---

## Need help?

- **Discussions**: [github.com/product-on-purpose/pm-skills/discussions](https://github.com/product-on-purpose/pm-skills/discussions) for setup questions and platform-specific tips.
- **Issues**: [github.com/product-on-purpose/pm-skills/issues](https://github.com/product-on-purpose/pm-skills/issues) for bugs, including platform-specific install bugs.
- **Full contributor guide**: [CONTRIBUTING.md](../../CONTRIBUTING.md).
