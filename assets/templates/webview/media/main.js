// Runs inside the webview. No Node, no vscode module: talk to the extension with postMessage.
// @ts-check
(function () {
  // acquireVsCodeApi can be called only once per webview.
  // eslint-disable-next-line no-undef
  const vscode = acquireVsCodeApi();
  const input = /** @type {HTMLInputElement} */ (document.getElementById("name"));
  const result = /** @type {HTMLElement} */ (document.getElementById("result"));

  // Restore what the user typed if the panel was hidden and shown again.
  const state = vscode.getState() || {};
  input.value = state.name || "";

  input.addEventListener("input", () => vscode.setState({ name: input.value }));
  document.getElementById("greet")?.addEventListener("click", () => {
    vscode.postMessage({ type: "greet", name: input.value });
  });

  window.addEventListener("message", (event) => {
    const msg = event.data;
    if (msg && msg.type === "greeting") {
      result.textContent = String(msg.text); // textContent, never innerHTML
    }
  });
})();
