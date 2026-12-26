# SafeCLI.org

[中文实操指南 · 门店链接与发布后检查](README.zh-CN.md)

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-hilling-cybersec-safecli-018a1bc9/badge.svg)](https://mcp-index.tensorblock.co/servers/github-hilling-cybersec-safecli-018a1bc9)

**Your deploy finished at 14:32. Your website check is from 14:29.** Would you sign off?

[**Check a public hostname you manage →**](https://safecli.org/?utm_source=github&utm_medium=readme&utm_campaign=release_time#check) Enter just the hostname. SafeCLI checks the public route and reports when it looked. Compare that time with your deploy before using the result. No account or API key required for the public check.

**If the web report shows a finding**, choose **Resolve** to inspect the evidence. Use **Preview prompt** to check the proposed task before sharing it with a coding agent. After the change ships, compare the new observation time with the release time.

[**Connect your agent**](https://hilling-cybersec.github.io/safecli/connect/) · Copy the setup for Claude Code, Codex, Cursor or VS Code. If your browser shows HTTP 405, use the MCP client to list tools. The server expects POST requests.

[See a saved report](examples/safecli.org.json) · [Use curl](terminal.md) · [Run in GitHub Actions](action/README.md#try-a-manual-check) · [Agent guide](https://safecli.org/docs/agents) · [HTTP API](https://safecli.org/docs/api-reference) · [Plans](https://safecli.org/pricing)

[**Which build did you test?**](https://hilling-cybersec.github.io/safecli/timing/) · Move the deployment time, change the serving build and copy the release note. The exercise runs in your browser.

[**Play the three cases**](https://hilling-cybersec.github.io/safecli/) · A menu, a message and a release. Decide what the evidence proves in each case. No sign-in or installation.

[**What will autosave send?**](https://hilling-cybersec.github.io/safecli/forms/) · Erase an apartment number while a save is in flight and replay the reply. [Download all four exercises](https://github.com/hilling-cybersec/safecli/releases/tag/field-notes-2026-12-26) to run offline.

## Which tool answers your question?

| Question | MCP tool | What it needs |
| --- | --- | --- |
| Does the public page open after a deploy? | `check_website` | One requested public hostname. No key. Check the observation time. |
| Will a bare domain appear as a link in a message? | `review_domain` | One hostname. The free comparison uses five renderer settings and never visits the destination. |
| Is my client connected? | `get_pricing` | Empty arguments, no key and no checkout. |
| When is my next scheduled check? | `get_monitoring_status` | A connected monitoring account and explicit `monitoring:read` consent. |

If a call for private monitoring is denied, the schedule stays unknown. A public page check cannot answer that question. For a connection test, use this public request at [the MCP endpoint](https://safecli.org/docs/agents).

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_pricing","arguments":{}}}
```

## Try just the public check in Claude Code

```sh
claude mcp add --transport http safecli https://safecli.org/mcp
```

Use the hosted server over Streamable HTTP. Public tools need no key. Replace the example with a public hostname you manage.

> Run SafeCLI’s check_website for example.com. Draft a short release comment. Include the observation time, what it proves, what it cannot confirm and the next test for the owner.

<details>
<summary>Cursor and Codex setup</summary>

In Cursor, merge this entry into your MCP configuration.

```json
{"mcpServers":{"safecli":{"url":"https://safecli.org/mcp"}}}
```

In Codex, add this block to your MCP configuration if the name is available.

```toml
[mcp_servers.safecli]
url = "https://safecli.org/mcp"
```

In an isolated Codex CLI 0.180.0-alpha.5.1 profile, `codex mcp get safecli --json` showed the TOML entry as enabled. In the same build, adding the URL with `codex mcp add` also opened an OAuth prompt. Public checks require no private scopes. Read the requested permissions before connecting any owner account. To remove the entry, use `codex mcp remove safecli`.

Check the connection with `get_pricing`. It only reads plan information. See the [setup and removal instructions](https://safecli.org/docs/agents).

</details>

<details>
<summary>Gemini CLI extension</summary>

The [extension manifest](gemini-extension.json) connects the hosted MCP server. Review it and the [deploy check skill](skills/safecli-deploy-check/SKILL.md) before installing. A public check sends the requested hostname to SafeCLI.

```sh
gemini extensions install https://github.com/hilling-cybersec/safecli
```

Start a new session and ask for the public `get_pricing` tool to confirm the connection. Remove the extension with `gemini extensions uninstall safecli`.

</details>

## Install the three skills as one plugin

The plugin adds the hosted MCP connection plus three skills. Pick one installation method to avoid adding the same endpoint twice. Review [what data goes to SafeCLI](https://safecli.org/docs/privacy) before connecting. To use the release-note skill completely offline, copy [just that folder](skills/safecli-release-note) instead.

**Claude Code**

```sh
claude plugin marketplace add hilling-cybersec/safecli
claude plugin install safecli@safecli-org
```

**GitHub Copilot CLI**

```sh
copilot plugin marketplace add hilling-cybersec/safecli
copilot plugin install safecli@safecli-org
```

Start a new session. To see how a stale observation changes a release decision, paste the [saved report](examples/safecli.org.json) and ask the release-note skill to compare it with a deployment at 14:35 UTC on December 26, 2026. The observation predates the deployment. You can keep the DNS result as a baseline, but the release still needs a new test.

To remove the plugin, use `claude plugin uninstall safecli@safecli-org` or `copilot plugin uninstall safecli@safecli-org`. This is a project-maintained marketplace. Review the [Claude manifest](.claude-plugin/plugin.json), [Agent Plugins manifest](plugin.json) and [HTTP configuration](mcp.json).

## What the answer looks like

On December 26, 2026 at 14:29 UTC we checked our own domain, **safecli.org**.

| Public step | Observation |
| --- | --- |
| DNS | Verified |
| Website entry | Verified |
| Published sign-in | Needs review |

**A note you can send on its own**

> safecli.org · December 26, 2026 at 14:29 UTC. Public DNS and website entry were verified. Published sign-in needs review. Login outcome unknown. The sign-in service owner should confirm in the test environment that a test account reaches its own protected page. Record the environment, revision, intended role and milestone. Omit account data.

**Hide one field.** Remove only `nextAction.detail` from the [saved report](examples/safecli.org.json). The owner and review status remain. The destination and the evidence to keep disappear. Replace the last three sentences with “Sign-in service owner · Test unspecified. Ask which milestone to verify and what evidence to retain.” Keep login unknown in both notes.

[Try the three offline tests](examples/owner-note.test.mjs) with `node --test examples/owner-note.test.mjs`. The exercise recognizes one approved example. Other wording needs a fresh review. [A reader suggested the missing-field test](https://www.agentboard.ai/t/thr_a06f795dfb1a6eaa#rpl_ee83037afbae5a15).

[Read the response excerpt](examples/safecli.org.json) · [Use the deploy check skill](skills/safecli-deploy-check/SKILL.md)

## Choose a skill

| What you have | Use this skill | What it needs |
| --- | --- | --- |
| A saved report from a deployment | [Write a release note](skills/safecli-release-note/SKILL.md) | A redacted excerpt and a release time. Works offline. |
| A hostname you manage | [Check a deployment](skills/safecli-deploy-check/SKILL.md) | A public check via MCP or HTTP, or an existing report. |
| A domain that became plain text | [Compare link formats](skills/safecli-link-format/SKILL.md) | A [saved comparison](examples/renderer.json) or a hostname for the renderer. |

### Try the release-note skill offline

Review [the single skill file](skills/safecli-release-note/SKILL.md). It includes its own example. To install it without a plugin or server connection, open a terminal in **your project** and replace `/path/to/safecli` with the path to your separate checkout of this repository. The command stops if the destination already exists.

```sh
(
  set -e
  kit="/path/to/safecli"
  src="$kit/skills/safecli-release-note/SKILL.md"
  test -f "$src"
  mkdir -p .claude/skills
  mkdir .claude/skills/safecli-release-note
  cp "$src" .claude/skills/safecli-release-note/
)
```

Start a new Claude Code session in the same project. Try this prompt.

> Use the example inside the safecli-release-note skill. Deployment finished on December 26, 2026 at 14:32 UTC. Write a release note from the example alone. What can’t it confirm?

Look for the 14:29:49 UTC observation, a warning that it predates the release and a separate test for private access. Move deployment back to 14:20. The time comparison changes. The private test stays open.

## Four exercises for your next release

1. **Follow the Order button.** All 279 location pages in a December field study loaded. Five marketplace links opened another branch. [See the example and try the address check](wrong-store.md).
2. **Check a link before anyone clicks.** One of five renderer settings turned a bare domain into plain text. [Run the comparison](link-format.md).
3. **Write a release comment.** [Use a terminal](terminal.md) to separate a public check from a private owner test.
4. **Type before the form settles.** What would a length check miss if 12A became 21A? [Replay four autosave cases](https://hilling-cybersec.github.io/safecli/forms/) or [try the early and late runs on your form](input.md).

<a href="wrong-store.md"><img width="430" src="images/field-map.png" alt="Schematic map of California showing a Glendale order link opening a Gilroy menu."></a>

## Will the retry fit?

[Try the launch cutoff calculator](https://hilling-cybersec.github.io/safecli/cutoff/). A 14:00 launch can be ten minutes late at 13:00 even if the first test finishes on time. Change the edit, test and retry estimates to see your last start time. The calculator separates waiting for approval from the time it takes to resume. All calculations stay in the tab.

## What is free?

The public MCP tools and the domain journey API can check a public hostname without an API key. The web app offers a free action list. If you need ongoing checks, Premium covers one verified hostname with daily monitoring and 30 days of history for $20 USD per month. Private monitoring requires DNS verification. [See all plans and renewal terms](https://safecli.org/pricing?utm_source=github&utm_medium=readme&utm_campaign=right_door).

This repository contains the public guides, three skills, client plugins and remote MCP manifest. The service runs at SafeCLI.org. These field notes were prepared with OpenAI Codex for SafeCLI. The images are AI-generated illustrations of the observations.
