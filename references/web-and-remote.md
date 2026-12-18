# Web extensions and remote development

## Web (vscode.dev, github.dev)

1. Add `"browser": "./dist/web/extension.js"` next to `main`. Build it with esbuild `platform: "browser"`, `format: "cjs"`, `vscode` external.
2. No Node APIs: no `fs`, `child_process`, `os`, `net`. Use `vscode.workspace.fs` for files and `fetch` for HTTP.
3. Polyfill only small pieces (`path` → `path-browserify`) and only if you must.
4. Test with `npx @vscode/test-web --extensionDevelopmentPath=. --browserType=chromium` or `vscode-test-web` in CI.
5. Declare `"virtualWorkspaces": true` only if the extension works when files are not on disk (GitHub repos opened in the browser).

## Remote (SSH, WSL, Dev Containers, Codespaces)

1. Default `extensionKind` is `["workspace"]`: the extension runs where the files are. That is right for anything that reads files or runs tools.
2. Use `["ui", "workspace"]` for UI-only extensions (themes, keymaps, a clipboard helper) so they also run locally.
3. Never assume a local path is the remote path. Use `Uri` objects and `vscode.env.asExternalUri` for ports and URLs opened in a browser.
4. `env.remoteName` tells you where you are (`ssh-remote`, `wsl`, `dev-container`, `codespaces`, or undefined).

## Workspace Trust

Declare `capabilities.untrustedWorkspaces`:
- `supported: true` if the extension never runs workspace code or tools.
- `supported: "limited"` with `restrictedConfigurations` listing settings that point to executables or run code; check `workspace.isTrusted` before using them.
- `supported: false` if it runs project scripts, compilers or tasks.
