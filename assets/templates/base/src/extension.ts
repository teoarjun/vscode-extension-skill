import * as vscode from "vscode";
import { HelloPanel } from "./webview/helloPanel"; // @webview
import { ItemsProvider } from "./tree/itemsProvider"; // @tree

// Runs once, the first time one of the extension's activation events fires.
// Keep it fast: register things here and do real work later, inside the handlers.
export function activate(context: vscode.ExtensionContext): void {
  const log = vscode.window.createOutputChannel("__DISPLAY_NAME__", { log: true });
  context.subscriptions.push(log);

  context.subscriptions.push(
    vscode.commands.registerCommand("__ID__.helloWorld", async () => {
      const greeting = vscode.workspace.getConfiguration("__ID__").get<string>("greeting", "Hello");
      log.info("helloWorld ran");
      await vscode.window.showInformationMessage(`${greeting} from __DISPLAY_NAME__!`);
    }),
  );

  // @webview
  context.subscriptions.push( // @webview
    vscode.commands.registerCommand("__ID__.openPanel", () => HelloPanel.show(context.extensionUri)), // @webview
  ); // @webview

  // @tree
  const items = new ItemsProvider(); // @tree
  context.subscriptions.push( // @tree
    vscode.window.createTreeView("__ID__.items", { treeDataProvider: items, showCollapseAll: true }), // @tree
    vscode.commands.registerCommand("__ID__.refreshItems", () => items.refresh()), // @tree
  ); // @tree
}

// Everything pushed to context.subscriptions is disposed automatically.
export function deactivate(): void {}
