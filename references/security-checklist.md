# Security checklist

Extensions run with the user's full permissions. Treat everything from the workspace, webviews, language models and the network as untrusted.

## Extension host

- [ ] No `eval`, `new Function`, or `vm` on strings from files, settings, webviews or models.
- [ ] Processes started with `execFile`/`spawn` and an args array; never `shell: true` or `exec` with a built string.
- [ ] Paths to executables from settings are respected only in trusted workspaces (`capabilities.untrustedWorkspaces: "limited"` + `restrictedConfigurations`).
- [ ] Secrets only in `context.secrets`; never in settings, `globalState`, logs, telemetry or error messages.
- [ ] Network calls over https only; certificates are not disabled (`rejectUnauthorized: false` is a bug).
- [ ] `MarkdownString.isTrusted` stays false for content that includes workspace or remote text; if commands are needed, use `isTrusted: { enabledCommands: [...] }`.
- [ ] Files written only inside the workspace or `globalStorageUri`; paths from input checked against `..`.
- [ ] URI handler (`registerUriHandler`) validates every query parameter and asks before acting.

## Webviews

- [ ] CSP: `default-src 'none'`, scripts by nonce, no `unsafe-eval`, no `unsafe-inline` scripts.
- [ ] `localResourceRoots` limited to the extension's own media folder.
- [ ] Workspace content rendered with `textContent`, never `innerHTML`.
- [ ] Every incoming message validated (type, fields, lengths).
- [ ] No remote scripts; bundle what you need.

## Supply chain

- [ ] Lockfile committed; `npm ci` in CI.
- [ ] `npm audit --omit=dev` clean for anything bundled.
- [ ] Publish tokens only in CI secrets; least scope (Marketplace: Manage).
- [ ] Packaged `.vsix` checked: no `.env`, keys, source maps with secrets, or test fixtures.

## Telemetry

- [ ] Use `vscode.env.isTelemetryEnabled` / `onDidChangeTelemetryEnabled` or `@vscode/extension-telemetry`; respect the user's setting.
- [ ] No file contents, paths with user names, or tokens in events.
- [ ] Document what you collect in the README and add a `telemetry.json`.
