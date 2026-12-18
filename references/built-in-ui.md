# Built-in UI first

Built-in UI is fast, themed, keyboard accessible and screen reader friendly with no extra work. Pick from this table before reaching for a webview.

| Need | API |
|---|---|
| Pick one or many from a list | `window.showQuickPick(items, { canPickMany, placeHolder })` or `createQuickPick()` for live filtering, buttons and multi-step flows |
| Ask for text | `window.showInputBox({ prompt, validateInput })` |
| Short message | `window.showInformationMessage / showWarningMessage / showErrorMessage` with action buttons |
| Long task | `window.withProgress({ location: ProgressLocation.Notification, cancellable: true }, ...)` |
| Always-visible status | `window.createStatusBarItem()` (set `name`, `tooltip`, `accessibilityInformation`) |
| Hierarchical data | `TreeDataProvider` + `window.createTreeView` (checkboxes, drag and drop, badges, `description`) |
| Inline info in code | `CodeLens`, `InlayHints`, `Hover`, decorations |
| Problems | `languages.createDiagnosticCollection` |
| Many files, side by side | `commands.executeCommand("vscode.diff", left, right, title)` |
| Logs | `createOutputChannel(name, { log: true })` |
| Onboarding | `contributes.walkthroughs` |

## Tree view tips

1. `getChildren` is called often: cache data and fire `onDidChangeTreeData` only when it changed.
2. Set `contextValue` on items and use `viewItem == ...` in `view/item/context` menus.
3. Give each item an `id` so selection and expansion survive refreshes.
4. Use `resourceUri` to get file icons and decorations for free.
5. Empty state: `viewsWelcome`, not a fake item.

## Message etiquette

1. Notifications interrupt. Use them for results the user asked for, errors they can act on, and nothing else.
2. Never show a notification on every activation or save.
3. Offer a "Don't show again" action for tips, stored in `globalState`.
