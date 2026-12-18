# Language features

## Pick the approach

| Situation | Use |
|---|---|
| Syntax colors only | `contributes.grammars` (TextMate JSON) + `contributes.languages` with a `language-configuration.json` (brackets, comments, auto-closing) |
| Snippets only | `contributes.snippets` |
| Validation for JSON or YAML files | `contributes.jsonValidation` with a JSON Schema |
| One or two simple features (hover, completion) for one editor | Direct providers: `languages.registerHoverProvider`, `registerCompletionItemProvider` |
| Full language support, heavy parsing, or reuse in other editors | A language server with `vscode-languageclient` + `vscode-languageserver` |

## Direct providers

```ts
context.subscriptions.push(
  vscode.languages.registerHoverProvider({ language: "mylang" }, {
    provideHover(doc, pos, token) {
      const range = doc.getWordRangeAtPosition(pos);
      if (!range || token.isCancellationRequested) return;
      return new vscode.Hover(new vscode.MarkdownString(`**${doc.getText(range)}**`));
    },
  }),
);
```

1. Use a `DocumentSelector` with `language` and, where it matters, `scheme: "file"` (skip `git:` and output documents).
2. Respect the `CancellationToken`: providers are called on every keystroke.
3. `MarkdownString` from workspace text: keep `isTrusted` false so links in user content cannot run commands.
4. Diagnostics: one `DiagnosticCollection` per source, cleared on document close.

## Language server

1. The server runs in its own process: a crash or slow parse does not freeze the extension host.
2. Client side: `new LanguageClient(id, name, serverOptions, clientOptions)`; stop it in `deactivate()`.
3. Bundle client and server as two esbuild entry points; the server is a separate `dist/server.js`.
4. Debounce validation and use incremental document sync.
5. For web extensions the server runs in a worker (`vscode-languageclient/browser`).

## Semantic tokens

Use `registerDocumentSemanticTokensProvider` only on top of a TextMate grammar; the grammar gives instant colors while semantic tokens load.
