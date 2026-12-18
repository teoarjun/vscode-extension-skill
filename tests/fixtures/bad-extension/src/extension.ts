import * as vscode from "vscode";
import * as fs from "fs";
import { execSync, exec } from "child_process";

const API_KEY = "sk_live_1234567890abcdefghijkl";

export async function activate(context: vscode.ExtensionContext) {
  const files = await vscode.workspace.findFiles("**/*");
  const root = vscode.workspace.rootPath;
  const data = fs.readFileSync(root + "/x.json", "utf8");
  const cfg = eval("(" + data + ")");
  vscode.commands.registerCommand("bad.hello", () => {
    exec(`git log ${cfg.branch}`, { shell: true });
    execSync("npm -v");
    console.log(files.length);
  });
  const panel = vscode.window.createWebviewPanel("bad", "Bad", vscode.ViewColumn.One, { enableScripts: true, retainContextWhenHidden: true });
  panel.webview.html = `<html><body><button onclick="go()">Go</button><img src="vscode-resource:/x.png"></body></html>`;
  context.globalState.update("authToken", API_KEY);
}
