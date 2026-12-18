import * as vscode from "vscode";

// A single webview panel with a strict Content Security Policy.
// Rules: scripts only with the nonce, resources only from media/, messages checked by type.
export class HelloPanel {
  static readonly viewType = "__ID__.helloPanel";
  private static current: HelloPanel | undefined;
  private readonly disposables: vscode.Disposable[] = [];

  static show(extensionUri: vscode.Uri): void {
    if (HelloPanel.current) {
      HelloPanel.current.panel.reveal();
      return;
    }
    const panel = vscode.window.createWebviewPanel(HelloPanel.viewType, "__DISPLAY_NAME__", vscode.ViewColumn.Active, {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(extensionUri, "media")],
    });
    HelloPanel.current = new HelloPanel(panel, extensionUri);
  }

  private constructor(
    private readonly panel: vscode.WebviewPanel,
    private readonly extensionUri: vscode.Uri,
  ) {
    this.panel.webview.html = this.html();
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    this.panel.webview.onDidReceiveMessage(
      (msg: unknown) => {
        // The webview is untrusted input: check the shape before using it.
        if (typeof msg === "object" && msg !== null && (msg as { type?: unknown }).type === "greet") {
          const name = String((msg as { name?: unknown }).name ?? "").slice(0, 100);
          void this.panel.webview.postMessage({ type: "greeting", text: `Hello, ${name || "friend"}!` });
        }
      },
      null,
      this.disposables,
    );
  }

  private html(): string {
    const webview = this.panel.webview;
    const media = (file: string) => webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, "media", file));
    const nonce = getNonce();
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https:; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${media("main.css")}">
  <title>__DISPLAY_NAME__</title>
</head>
<body>
  <main>
    <h1>__DISPLAY_NAME__</h1>
    <label for="name">Your name</label>
    <input id="name" type="text" autocomplete="name">
    <button id="greet" type="button">Greet</button>
    <p id="result" role="status" aria-live="polite"></p>
  </main>
  <script nonce="${nonce}" src="${media("main.js")}"></script>
</body>
</html>`;
  }

  private dispose(): void {
    HelloPanel.current = undefined;
    this.panel.dispose();
    while (this.disposables.length) this.disposables.pop()?.dispose();
  }
}

function getNonce(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let text = "";
  for (let i = 0; i < 32; i++) text += chars.charAt(Math.floor(Math.random() * chars.length));
  return text;
}
