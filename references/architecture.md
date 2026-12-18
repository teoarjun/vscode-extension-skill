# Architecture

## Where code runs

| Part | Runs in | Can use | Cannot use |
|---|---|---|---|
| Extension code (`main`) | Extension host, a Node.js process separate from the UI | `vscode` API, Node APIs, npm packages | The DOM. It cannot draw UI directly. |
| Web extension code (`browser`) | A web worker (vscode.dev, github.dev, Codespaces in the browser) | `vscode` API, browser APIs | Node APIs (`fs`, `child_process`, `path` without a polyfill) |
| Webview | A sandboxed iframe | HTML, CSS, JS, `acquireVsCodeApi()` | `vscode` API, Node. Talks to the extension with `postMessage` only. |
| Language server (optional) | Its own process, any language | Anything | The `vscode` API. Talks LSP to the client in the extension. |

In Remote (SSH, WSL, Dev Containers, Codespaces) a "workspace" extension runs on the remote machine; a "ui" extension runs locally. Set `extensionKind` only if the default is wrong (see [web-and-remote.md](web-and-remote.md)).

## Recommended layout

```
my-extension/
  package.json          manifest: identity, engines, contributes, scripts
  src/
    extension.ts        activate() and deactivate() only: wiring, no business logic
    commands/           one file per command handler
    webview/            panel classes (HTML builder, message handling)
    tree/               TreeDataProviders
    core/               pure logic with no `vscode` import, unit-testable with plain Node
    test/               integration tests run inside VS Code
  media/                webview scripts, CSS, images (shipped)
  images/icon.png       Marketplace icon (PNG, 128x128 or 256x256)
  dist/                 esbuild output (shipped)
  out/                  tsc output for tests (not shipped)
  .vscodeignore         what NOT to put in the .vsix
```

Keep `vscode` imports out of `core/` so most logic can be tested fast with Node's test runner or Vitest, without starting VS Code.

## Lifecycle

1. VS Code reads `package.json` at startup. Nothing of your code runs yet.
2. When an activation event fires (a contributed command is run, a view opens, a language file opens), VS Code loads `main` and calls `activate(context)` once.
3. `activate` registers commands, providers and listeners and pushes each returned `Disposable` to `context.subscriptions`.
4. On window close, disable or update, VS Code disposes everything in `context.subscriptions`, then calls `deactivate()`. Return a Promise from `deactivate` only for short cleanup, such as stopping a language client.

## Where to keep data

| Data | Use |
|---|---|
| User preferences | `contributes.configuration` + `workspace.getConfiguration()` |
| Secrets (tokens, API keys) | `context.secrets` (SecretStorage, OS keychain) |
| Small state per machine | `context.globalState` (call `setKeysForSync` to sync chosen keys) |
| Small state per workspace | `context.workspaceState` |
| Files and caches | `context.globalStorageUri` / `context.storageUri` with `workspace.fs` |
| Logs | `window.createOutputChannel(name, { log: true })` |
