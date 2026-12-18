import * as vscode from "vscode";

// A tree view in the Explorer. Built-in UI like this is keyboard and screen reader friendly
// for free, so prefer it over a webview when a list or tree is enough.
export class ItemsProvider implements vscode.TreeDataProvider<Item> {
  private readonly changed = new vscode.EventEmitter<Item | undefined>();
  readonly onDidChangeTreeData = this.changed.event;

  refresh(): void {
    this.changed.fire(undefined);
  }

  getTreeItem(item: Item): vscode.TreeItem {
    return item;
  }

  getChildren(parent?: Item): Item[] {
    if (!parent) {
      return [new Item("Getting started", vscode.TreeItemCollapsibleState.Expanded)];
    }
    return [new Item("Edit src/tree/itemsProvider.ts"), new Item("Run the refresh button above")];
  }

  dispose(): void {
    this.changed.dispose();
  }
}

class Item extends vscode.TreeItem {
  constructor(label: string, state = vscode.TreeItemCollapsibleState.None) {
    super(label, state);
    this.tooltip = label;
  }
}
