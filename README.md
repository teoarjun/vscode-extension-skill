# VS Code Extension Skill

**An Agent Skill that teaches Claude (and other skill-aware AI agents) to build, fix, review and ship Visual Studio Code extensions that activate fast, stay secure, are accessible and pass Marketplace checks.**

![VS Code](https://img.shields.io/badge/VS%20Code-1.100%2B-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-esbuild-3178c6) ![Open VSX](https://img.shields.io/badge/Open%20VSX-ready-purple) ![License: MIT](https://img.shields.io/badge/License-MIT-yellow)

Most extension prompts tell the AI what to do and hope. This skill also ships **scripts that check the AI's work**: a `package.json` linter, a code scanner, a scaffolder and a packager that builds a clean `.vsix`. Works with Claude Code, Codex, Cursor, Gemini CLI and other tools that read `SKILL.md` skills.

---

## Contents

1. [What you get](#what-you-get)
2. [Why this skill](#why-this-skill)
3. [Install](#install)
4. [Use it](#use-it)
5. [Scripts](#scripts)
6. [What the checks catch](#what-the-checks-catch)
7. [Accessibility](#accessibility)
8. [Folder layout](#folder-layout)
9. [Limits](#limits)
10. [Contributing](#contributing)
11. [Author and license](#author-and-license)

---

## What you get

| You ask | The skill gives the AI |
|---|---|
| "Make me a VS Code extension that…" | A working TypeScript starter: esbuild bundle, launch config, integration tests, icon, README, CHANGELOG, MIT license |
| "Add a webview panel" | A secure panel: CSP with nonce, `localResourceRoots`, message validation, theme colors, keyboard and screen reader basics (`--webview`) |
| "Add a sidebar tree" | A TreeDataProvider with refresh, a view, a title-bar button and an empty state (`--tree`) |
| "Why does it say command not found?" | Contribution rules, and a scanner that finds contributed-but-unregistered commands |
| "VS Code got slow after installing it" | Activation and performance guide; the linter flags `*` activation, the scanner flags slow `activate()` |
| "Add Copilot / AI features" | Language Model API, chat participants, agent-mode tools and MCP server providers, with safe patterns |
| "Make it work on vscode.dev / WSL" | Web extension and Remote guide, Workspace Trust settings |
| "Review my extension" | Linter + scanner + security checklist + 24 pitfalls, reported as a table |
| "Publish it" | `.vsix` with only what belongs in it, plus Marketplace and Open VSX steps (you run the publish) |

## Why this skill

| | Typical prompt-only skill | This skill |
|---|---|---|
| Format | One long prompt | Short `SKILL.md` + scripts + 13 focused guides loaded only when needed |
| Checks the AI's output | No | `package.json` linter and code scanner, exit code 1 on errors |
| Starter project | Sometimes | Yes: esbuild, `@vscode/test-cli` tests, F5 launch config, PNG icon |
| Marketplace rules (PNG icon, plain semver, `@types/vscode` vs `engines`, https images) | Rarely | Checked automatically |
| Webview security | Rules only | Template + scan for missing CSP, nonce, `innerHTML`, `unsafe-eval` |
| AI features (Language Model API, chat, tools, MCP) | Not covered | Guide with safe patterns |
| Accessibility | A line or none | Guide for tree items, status bar and webviews, plus scanner checks |
| Self-tests | No | `tests/run.sh` scaffolds four variants and runs both checks on a broken fixture |

## Install

### Any agent, with the skills CLI

```bash
npx skills add teoarjun/vscode-extension-skill
```

### Claude Code

```bash
git clone https://github.com/teoarjun/vscode-extension-skill.git

# For you, in every project
cp -R vscode-extension-skill ~/.claude/skills/vscode-extension

# Or for one project only
cp -R vscode-extension-skill .claude/skills/vscode-extension
```

Restart Claude Code. The skill loads by itself when you ask about a VS Code extension.

### Claude apps

1. Download the repository as a zip (Code → Download ZIP).
2. In Claude, open Settings, go to the Skills section and upload the zip.
3. Turn the skill on.

### Other agents

Codex, Cursor, Gemini CLI and others that read `SKILL.md` skills: put the folder where your tool looks for skills (see its docs). The scripts need **Node.js 18+** and **bash**; building a starter needs **Node.js 20+** and npm.

## Use it

Ask in plain words:

```text
Make a VS Code extension that counts TODO comments in the open file and shows the count in the status bar.
```

```text
Add a webview to ./my-tool that previews the selected JSON as a table.
```

```text
Review ./my-tool for security, performance and Marketplace problems.
```

```text
Package ./my-tool for the Marketplace and Open VSX.
```

The AI scaffolds, edits, runs both checks, fixes what they report, and tells you how to run it with F5.

## Scripts

```bash
# 1. Create an extension
node scripts/scaffold.mjs --name "Todo Counter" --publisher my-publisher --out ./todo-counter
#    options: --description "..."  --engine 1.100.0  --repo <url>  --author "Name"  --webview  --tree

# 2. Check package.json (exit 1 on ERROR, --json for machine output)
node scripts/check_package.mjs ./todo-counter

# 3. Scan the code (exit 1 on ERROR)
node scripts/scan_code.mjs ./todo-counter

# 4. Build the .vsix (runs both checks and the production build first)
bash scripts/package.sh ./todo-counter ./vsix
#    -> vsix/todo-counter-0.0.1.vsix
```

Silence a code warning you have checked with a comment on that line: `// scan-ok: reason`.

## What the checks catch

**`check_package.mjs`**

1. Missing identity fields, bad name, placeholder publisher, non-plain version (`1.0.0-beta`).
2. `@types/vscode` newer than `engines.vscode`; the deprecated `vscode` package; `enabledApiProposals`.
3. `main` or `browser` pointing to a missing file or a `.ts` file.
4. `"*"` activation; activation events that are generated automatically.
5. Invalid categories, more than 30 keywords.
6. Icon missing, SVG, smaller than 128px or not square (read from the PNG header).
7. Missing repository, license or LICENSE file, CHANGELOG, `.vscodeignore`.
8. README left as generator text, http or untrusted SVG images.
9. Commands without title or category; menus and keybindings that point to unknown commands.
10. Settings without type or description, secret-looking setting keys, unknown view containers, missing Workspace Trust declaration.

**`scan_code.mjs`**

1. Contributed commands never registered; registrations not pushed to `context.subscriptions`.
2. `activate()` awaiting slow work before registering.
3. `eval`, `new Function`, `exec` with built strings, `shell: true`, sync fs and child processes.
4. Hard-coded secrets, secrets in `globalState`, plain http requests.
5. Webviews with scripts but no CSP, no `localResourceRoots`, scripts without nonce, inline handlers, `unsafe-eval`, `unsafe-inline`, `innerHTML`, old `vscode-resource:` URLs.
6. Deprecated APIs and kits (`workspace.rootPath`, Webview UI Toolkit, `retainContextWhenHidden`).
7. Accessibility basics in webview HTML (`lang`, image `alt`).

## Accessibility

Built-in UI is accessible by default, so the skill prefers it. When a webview is needed, the template ships labels, visible focus, `aria-live` status, theme colors that follow high contrast, and reduced motion. [references/accessibility.md](references/accessibility.md) has a test list for keyboard, screen readers (NVDA, VoiceOver), high contrast and zoom.

## Folder layout

```
vscode-extension/
├── SKILL.md                     # what the AI reads first
├── scripts/
│   ├── scaffold.mjs             # new extension
│   ├── check_package.mjs        # package.json linter
│   ├── scan_code.mjs            # code scanner
│   └── package.sh               # checks + build + .vsix
├── references/                  # 13 guides, loaded only when needed
├── assets/templates/
│   ├── base/                    # TypeScript + esbuild + tests starter
│   ├── webview/                 # secure webview panel
│   └── tree/                    # tree view provider
├── tests/
│   ├── run.sh                   # self-test (add --full to npm install, compile and package)
│   └── fixtures/bad-extension/  # deliberately broken extension
└── evals/
    ├── evals.json               # test prompts with assertions
    └── test-prompts.md
```

## Limits

1. The checks are pattern based. They catch common mistakes, not every bug, so still press F5 and try the extension.
2. AI APIs in VS Code change often; the guide links the official docs and the AI should check them first.
3. Publishing needs your own Marketplace and Open VSX tokens; the skill never publishes for you.
4. Notebook renderers, custom editors and debug adapters are mentioned but not covered in depth.

## Contributing

Issues and pull requests are welcome.

1. Keep `SKILL.md` under 500 lines; put detail in `references/`.
2. Run `bash tests/run.sh` (and `--full` if you changed the template) before you open a pull request.
3. Add a prompt to `evals/evals.json` for any new behaviour.

## Author and license

Made by **Arjun Teotia** ([github.com/teoarjun](https://github.com/teoarjun)). Also see [browser-extension-skill](https://github.com/teoarjun/browser-extension-skill).

MIT License. See [LICENSE](LICENSE).
