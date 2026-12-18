# Testing

## Three layers

| Layer | Tool | What it covers | Speed |
|---|---|---|---|
| Unit | Node test runner, Mocha or Vitest on `src/core/` | Pure logic with no `vscode` import | Milliseconds |
| Integration | `@vscode/test-cli` + `@vscode/test-electron` | Activation, commands, providers inside a real VS Code | Seconds; downloads VS Code once |
| Manual | F5 (Extension Development Host) | Look, feel, keyboard, screen reader | Minutes |

## Integration setup (the scaffold already has this)

`.vscode-test.mjs`:
```js
import { defineConfig } from "@vscode/test-cli";
export default defineConfig({
  files: "out/test/**/*.test.js",
  launchArgs: ["--disable-extensions"],
  mocha: { ui: "tdd", timeout: 20000 },
});
```
`npm test` runs `vscode-test`, which downloads the VS Code version from `version` (default: stable) into `.vscode-test/`.

Good integration tests:
1. The extension is present: `vscode.extensions.getExtension("publisher.name")`.
2. It activates: `await ext.activate()` and `ext.isActive`.
3. Contributed commands are registered: `vscode.commands.getCommands(true)`.
4. A command runs without throwing and changes what it should (open a document with `workspace.openTextDocument({ content })`, run the command, read the result).
5. Test against the minimum `engines.vscode` too: add a second config with `version: "1.100.0"`.

## CI (GitHub Actions)

```yaml
jobs:
  test:
    strategy: { matrix: { os: [ubuntu-latest, windows-latest, macos-latest] } }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: xvfb-run -a npm test
        if: runner.os == 'Linux'
      - run: npm test
        if: runner.os != 'Linux'
```
Linux needs a virtual display (`xvfb-run -a`). Cache `.vscode-test/` to skip the download.

## Debugging tips

1. F5 uses `.vscode/launch.json` ("Run Extension"). Breakpoints work in `src/` thanks to source maps.
2. Extension host log: Output panel → "Extension Host". Your own log: your LogOutputChannel.
3. **Developer: Reload Window** (Ctrl+R in the dev host) reloads after a rebuild.
4. Webview DevTools: **Developer: Open Webview Developer Tools**.
