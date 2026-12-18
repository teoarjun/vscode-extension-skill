# Common pitfalls

| # | Pitfall | Fix |
|---|---|---|
| 1 | `"activationEvents": ["*"]` | Remove it; contributions activate the extension automatically (1.74+) |
| 2 | Slow `activate()` (network, workspace scan) | Register first; do the work on first use |
| 3 | Command in `contributes` but not registered | Register every id; `scan_code.mjs` checks this |
| 4 | Disposables not pushed to `context.subscriptions` | Push every registration and listener |
| 5 | `@types/vscode` newer than `engines.vscode` | Pin `@types/vscode` to `~` the engine version; vsce refuses otherwise |
| 6 | Using the old `vscode` npm package | Remove it; use `@types/vscode` + `@vscode/test-electron` |
| 7 | SVG Marketplace icon | PNG, 128x128 or larger |
| 8 | Shipping `node_modules`, `src/`, tests in the `.vsix` | Bundle with esbuild, `--no-dependencies`, and a `.vscodeignore` |
| 9 | Dependencies needed at runtime left in devDependencies while not bundled | Bundle them, or move to `dependencies` and package without `--no-dependencies` |
| 10 | `retainContextWhenHidden` everywhere | Save state with `setState` and rebuild |
| 11 | Webview without CSP, inline scripts, `innerHTML` with workspace text | CSP with nonce; `textContent`; send data with `postMessage` |
| 12 | Trusting webview messages | Check `type` and fields; never pass them to a shell |
| 13 | `child_process.exec` with a template string | `execFile`/`spawn` with an args array; no `shell: true` |
| 14 | Secrets in settings or `globalState` | `context.secrets` |
| 15 | `readFileSync` / `execSync` in the extension host | Async APIs |
| 16 | `workspace.rootPath` | `workspace.workspaceFolders` (multi-root) |
| 17 | Hard-coded `/` paths, `file://` strings | `vscode.Uri.joinPath`, `Uri.file` |
| 18 | Assuming files are on disk | Use `workspace.fs`; check `uri.scheme` |
| 19 | Version `1.0.0-beta` | Plain `x.y.z`; use odd/even minor for pre-release |
| 20 | Notifications on every activation | Show only on user actions; offer "Don't show again" |
| 21 | Ignoring `CancellationToken` in providers | Check `token.isCancellationRequested` |
| 22 | `console.log` for logs | A `LogOutputChannel` |
| 23 | Webview UI Toolkit in new code | It is deprecated; plain HTML + theme variables |
| 24 | Proposed APIs in a Marketplace build | Not allowed; wait until the API is stable |
