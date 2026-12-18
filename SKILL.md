---
name: vscode-extension
description: Build, fix, review and ship Visual Studio Code extensions in TypeScript. Use when the user wants to create a VS Code extension, add commands, settings, keybindings, menus, a tree view, a webview panel or sidebar, a language feature (hover, completion, diagnostics, language server), Copilot or AI features (Language Model API, chat participant, agent tools, MCP server provider), make it work on vscode.dev or in remote/WSL, fix slow activation or a broken extension, write tests with @vscode/test-cli, or package and publish to the VS Code Marketplace and Open VSX. Also works for Cursor, Windsurf and VSCodium extensions.
license: MIT
metadata:
  author: Arjun Teotia
  version: 0.1.0
---

# VS Code Extension

Build extensions that activate fast, stay secure, are accessible, and pass Marketplace checks on the first try. Scripts check the work, so do not rely on reading alone.

## Quick start: new extension

1. Ask (or infer) four things: what it does, how the user starts it (command, view, file type, chat), which UI it needs (built-in UI, tree view, webview), and the publisher id. If unknown, keep the placeholder and say so.
2. Scaffold:
   ```bash
   node scripts/scaffold.mjs --name "My Tool" --publisher my-publisher --out ./my-tool
   ```
   Options: `--description "..."`, `--engine 1.100.0`, `--repo https://github.com/me/my-tool`, `--author "Name"`, `--webview` (secure panel), `--tree` (sidebar tree view).
3. Install and build: `cd my-tool && npm install && npm run compile`.
4. Edit. Keep the layout in [references/architecture.md](references/architecture.md): `extension.ts` only wires things up; logic in `src/core/` with no `vscode` import.
5. After every change run both checks. Fix every `ERROR`; fix every `WARN` or keep it with a `// scan-ok: reason` comment on that line:
   ```bash
   node scripts/check_package.mjs ./my-tool
   node scripts/scan_code.mjs ./my-tool
   ```
6. Tell the user how to run it (see "Run and test") and go through the output checklist.

## Workflow for any change

1. Read `package.json` first: `engines`, `main`, `contributes` and `activationEvents` show everything the extension exposes.
2. Pick the right UI. Built-in UI first ([references/built-in-ui.md](references/built-in-ui.md)); webview only when nothing built-in fits ([references/webviews.md](references/webviews.md)).
3. New command, setting, menu, view or keybinding: add it to `contributes` and register it in code ([references/contributions.md](references/contributions.md)).
4. Language support: read [references/language-features.md](references/language-features.md) to choose providers or a language server.
5. AI features: read [references/ai-features.md](references/ai-features.md) and check the current API docs before coding.
6. Check [references/pitfalls.md](references/pitfalls.md) for the area you touched, then re-run both checks and `npm test`.

## Hard rules

1. Never `"activationEvents": ["*"]`. Contributions activate the extension; add `onLanguage:`, `workspaceContains:` or `onStartupFinished` only when needed ([references/activation-performance.md](references/activation-performance.md)).
2. `activate()` registers and returns. No network, workspace scans or process spawns before registration.
3. Push every `Disposable` into `context.subscriptions`.
4. Every contributed command is registered; every registered public command is contributed with a `title` and `category`.
5. `@types/vscode` is pinned to the `engines.vscode` version (`~1.100.0` with `^1.100.0`). Never use the deprecated `vscode` npm package or proposed APIs in a published build.
6. Secrets go in `context.secrets`. Never in settings, `globalState`, logs or the repo.
7. Child processes: `execFile`/`spawn` with an args array. No `shell: true`, no `exec` with a built string, no sync I/O in the extension host.
8. Webviews: CSP `default-src 'none'` with a script nonce, `localResourceRoots` set, `asWebviewUri` for every file, `textContent` for workspace text, every incoming message validated.
9. Marketplace icon is a PNG of at least 128x128. Version is plain `x.y.z`.
10. Bundle with esbuild; ship `dist/` only.

## Run and test

| What | How |
|---|---|
| Try it | Open the folder in VS Code, press F5 ("Run Extension"), run the command from the Command Palette in the new window |
| Reload after a change | `npm run watch` in a terminal, then **Developer: Reload Window** in the dev host |
| Integration tests | `npm test` (downloads VS Code once; on Linux CI use `xvfb-run -a npm test`) |
| Logs | Output panel → your channel; "Extension Host" for activation errors |
| Webview DevTools | **Developer: Open Webview Developer Tools** |

Details and a CI matrix: [references/testing.md](references/testing.md). For vscode.dev, Remote and Workspace Trust: [references/web-and-remote.md](references/web-and-remote.md).

## Ship it

1. Read [references/publishing.md](references/publishing.md).
2. Package:
   ```bash
   bash scripts/package.sh ./my-tool ./vsix            # add --pre-release for an odd-minor pre-release
   ```
   It runs both checks and the production build, then writes `vsix/<name>-<version>.vsix`, lists its files and warns if sources or `node_modules` got in.
3. Publishing (`vsce publish`, `ovsx publish`) is the author's step with their own tokens. Print the commands; do not run them unless the user asks and has set the token in their environment.

## Review an existing extension

Run `check_package.mjs` and `scan_code.mjs`, then go through [references/security-checklist.md](references/security-checklist.md), [references/pitfalls.md](references/pitfalls.md) and [references/accessibility.md](references/accessibility.md). Report a table: file, problem, risk, fix. Measure activation with **Developer: Show Running Extensions** when speed is the complaint.

## Output checklist

Before you say the extension is done, confirm each line:

1. Both checks pass with no `ERROR`; `npm run compile` passes.
2. Every contributed command runs from the Command Palette; nothing shows "command not found".
3. No `*` activation; `activate()` does no slow work.
4. Webviews (if any) have CSP, nonce, `localResourceRoots`, and keyboard and screen reader access.
5. README has features, commands, settings, and an https image or GIF; CHANGELOG has the version.
6. You said what you ran (compile, checks, tests, package) and what you could not run (for example, a real VS Code window).

## Files in this skill

| Path | Use it for |
|---|---|
| `scripts/scaffold.mjs` | New extension: esbuild, TypeScript, tests, launch config, icon, MIT license; optional webview and tree view |
| `scripts/check_package.mjs` | Lint `package.json`: identity, engines vs `@types/vscode`, activation, contributions, icon, README, Marketplace rules |
| `scripts/scan_code.mjs` | Lint the code: unregistered commands, missing disposables, slow activation, shell and secret risks, webview CSP and DOM risks, accessibility basics |
| `scripts/package.sh` | Checks, production build, `.vsix` and its file list |
| `references/architecture.md` | Where code runs, layout, lifecycle, where to keep data |
| `references/activation-performance.md` | Activation events and speed |
| `references/contributions.md` | Commands, menus, keybindings, when clauses, settings, views |
| `references/built-in-ui.md` | QuickPick, InputBox, TreeView, progress, status bar |
| `references/webviews.md` | Secure webviews, messaging, state, theming, frameworks |
| `references/language-features.md` | Providers vs language server |
| `references/ai-features.md` | Language Model API, chat participants, agent tools, MCP |
| `references/web-and-remote.md` | vscode.dev, Remote, Workspace Trust |
| `references/testing.md` | Unit and integration tests, CI |
| `references/publishing.md` | vsce, Open VSX, pre-release, CI release, listing |
| `references/accessibility.md` | Accessible tree items, status bar, webviews |
| `references/security-checklist.md` | Review checklist |
| `references/pitfalls.md` | 24 common mistakes with fixes |
| `assets/templates/` | Base project, webview panel, tree view |
