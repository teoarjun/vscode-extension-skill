# Activation and performance

Every extension shares one extension host. A slow or blocking extension makes all of VS Code feel slow, and users find the culprit in **Developer: Show Running Extensions**.

## Activation events

| Need | Event |
|---|---|
| User runs a contributed command, opens a contributed view, or opens a file of a contributed language | Nothing: generated automatically from `contributes` (VS Code 1.74+) |
| Work when a file of a language opens | `onLanguage:typescript` |
| Workspace contains a marker file | `workspaceContains:**/angular.json` |
| Background work after startup | `onStartupFinished` |
| Restore a webview panel after reload | `onWebviewPanel:<viewType>` |
| A URI handler (`vscode://publisher.name/...`) | `onUri` |
| Never | `*` (starts with every window; reviewers and users will complain) |

## Rules

1. `activate()` registers and returns. No network calls, no `findFiles` over the whole workspace, no spawning processes before registering commands.
2. Do heavy work on first use, inside the handler, and show progress with `window.withProgress`.
3. Never use sync Node I/O (`readFileSync`, `execSync`) in the extension host. Use `vscode.workspace.fs` or `fs/promises`.
4. Bundle with esbuild. Hundreds of small files from `node_modules` load slowly and bloat the `.vsix`.
5. Lazy-load big dependencies: `const { parse } = await import("./heavy")` inside the handler; esbuild keeps dynamic imports as separate chunks only with `splitting` and ESM, so for CJS bundles keep heavy code in rarely used commands.
6. Debounce reactions to `onDidChangeTextDocument` (300–500 ms) and cancel stale work with the `CancellationToken` providers receive.
7. File watchers: watch narrow globs with `workspace.createFileSystemWatcher`, never `**/*`.
8. Status bar items and decorations: update at most a few times a second.

## Measure

- **Developer: Show Running Extensions**: activation time per extension.
- **Developer: Startup Performance**: what ran at startup.
- Profile the extension host from the Running Extensions view (record a CPU profile).
