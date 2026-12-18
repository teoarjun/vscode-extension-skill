# Webviews

Use a webview only when built-in UI (QuickPick, TreeView, notifications, a custom text editor) cannot do the job. Webviews cost memory, need their own accessibility work and must be secured.

## Secure setup (copy this)

```ts
const panel = vscode.window.createWebviewPanel("myTool.preview", "Preview", vscode.ViewColumn.Beside, {
  enableScripts: true,
  localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "media")],
});
const nonce = getNonce();
panel.webview.html = `<!DOCTYPE html><html lang="en"><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${panel.webview.cspSource} https:; style-src ${panel.webview.cspSource}; script-src 'nonce-${nonce}';">
<link rel="stylesheet" href="${panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, "media", "main.css"))}">
</head><body>...<script nonce="${nonce}" src="${panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, "media", "main.js"))}"></script></body></html>`;
```

1. `default-src 'none'`, then allow only what you need. No `'unsafe-eval'`, no `'unsafe-inline'` scripts.
2. Every `<script>` has the nonce. No inline `onclick=`.
3. `localResourceRoots` limited to your `media` (or `dist/webview`) folder.
4. Every local URL goes through `webview.asWebviewUri`. The old `vscode-resource:` scheme no longer works.
5. Messages from the webview are untrusted input: check `type` and every field before acting.
6. Never put workspace text into HTML with string concatenation. Send it as data with `postMessage` and render with `textContent`.

## Messaging

```ts
// extension → webview
panel.webview.postMessage({ type: "data", items });
// webview → extension
panel.webview.onDidReceiveMessage((msg) => { if (msg?.type === "open") ... }, null, disposables);
```
In the webview: `const vscode = acquireVsCodeApi();` (once), `vscode.postMessage(...)`, `window.addEventListener("message", ...)`.

## State

- Hidden panels are destroyed and rebuilt. Save small UI state with `vscode.setState()` / `getState()` in the webview.
- To restore panels after a reload, register `window.registerWebviewPanelSerializer(viewType, ...)` and add `onWebviewPanel:<viewType>` activation.
- `retainContextWhenHidden: true` keeps everything in memory. Use it only for views that truly cannot be rebuilt (a running game, a live terminal).

## Webview views (sidebar)

`window.registerWebviewViewProvider(id, provider)` plus a `"type": "webview"` entry in `contributes.views`. Same security rules.

## Theming

Use CSS variables VS Code injects: `--vscode-foreground`, `--vscode-editor-background`, `--vscode-button-background`, `--vscode-focusBorder`, `--vscode-font-family`. Body classes `vscode-light`, `vscode-dark`, `vscode-high-contrast`, `vscode-high-contrast-light` let you adjust per theme.

## UI kits and frameworks

- The Webview UI Toolkit (`@vscode/webview-ui-toolkit`) is deprecated and archived. Do not start new work with it.
- Plain HTML + theme variables is enough for most panels. For components, `@vscode-elements/elements` is a maintained alternative.
- React, Svelte or Vue: build them with Vite or esbuild into `dist/webview/`, load the bundle with a nonce, keep the same CSP.
