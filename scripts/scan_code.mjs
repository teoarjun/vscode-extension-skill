#!/usr/bin/env node
// Scan a VS Code extension's source for patterns that slow VS Code down, open security
// holes in webviews, leak secrets, or fail at runtime.
// Usage: node scan_code.mjs <extension-dir> [--json]
// Exit code 1 when any ERROR is found. Skips node_modules, dist, out and hidden folders.
// Silence a WARN or INFO on one line with a trailing comment: // scan-ok: reason

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

const root = resolve(process.argv[2] ?? ".");
const asJson = process.argv.includes("--json");
const skipDirs = new Set(["node_modules", "dist", "out", "build", "coverage", ".vscode-test"]);
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    if (f.startsWith(".") || skipDirs.has(f)) return [];
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

let pkg = {};
try {
  pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
} catch {
  /* scanning a folder without package.json still works */
}

const files = existsSync(root) ? walk(root) : [];
const code = files.filter((f) => [".ts", ".js", ".mjs", ".cjs", ".tsx", ".jsx"].includes(extname(f)) && !f.endsWith(".d.ts") && !/esbuild\.m?js$|webpack\.config|\.vscode-test\.m?js$/.test(f));
const html = files.filter((f) => [".html", ".htm"].includes(extname(f)));
// Webview-side scripts live in media/ (or webview-ui/); they run in a browser sandbox, not Node.
const isWebviewScript = (rel) => /^(media|webview-ui|webview|resources)\//.test(rel);
const isTest = (rel) => /(^|\/)(test|tests|__tests__)\//.test(rel) || /\.test\.[jt]s$/.test(rel);

const findings = [];
const add = (level, file, line, message) => findings.push({ level, file, line, message });

// [level, regex, message, where] where: "ext" extension host, "web" webview script, "any"
const rules = [
  // Security
  ["ERROR", /\beval\s*\(/, "eval() runs arbitrary code. Parse data instead (JSON.parse) or use a real parser.", "any"],
  ["ERROR", /\bnew\s+Function\s*\(/, "new Function() runs arbitrary code.", "any"],
  ["ERROR", /(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'`][A-Za-z0-9_\-\.]{16,}["'`]/i, "Hard-coded secret. Everything in a .vsix is public. Ask the user once and keep it in context.secrets (SecretStorage).", "any"],
  ["WARN", /(?:globalState|workspaceState)\.update\(\s*["'`][^"'`]*(?:token|password|secret|key)/i, "Secrets in globalState/workspaceState are stored in plain text. Use context.secrets.", "ext"],
  ["WARN", /\bexec(?:Sync)?\s*\(\s*`/, "exec with a template string is a command injection risk when it holds paths or user input. Use execFile/spawn with an args array.", "ext"],
  ["WARN", /shell\s*:\s*true/, "shell: true lets file names and settings inject shell commands. Pass an args array without a shell.", "ext"],
  ["WARN", /\.(?:innerHTML|outerHTML)\s*\+?=(?!=)/, "innerHTML in a webview is an XSS risk with any non-static text. Use textContent or build nodes.", "web"],
  ["WARN", /\binsertAdjacentHTML\s*\(/, "insertAdjacentHTML with data is an XSS risk. Build nodes instead.", "web"],
  ["WARN", /fetch\s*\(\s*["'`]http:\/\//, "Plain http:// request. Use https://.", "any"],
  ["ERROR", /vscode-resource:/, "The vscode-resource: scheme is gone. Use webview.asWebviewUri(uri).", "any"],
  ["WARN", /'unsafe-eval'/, "'unsafe-eval' in the webview CSP defeats it. Remove it.", "any"],
  ["WARN", /script-src[^"`;]*'unsafe-inline'/, "'unsafe-inline' scripts in the webview CSP. Use a nonce instead.", "any"],
  // Performance and correctness in the extension host
  ["WARN", /\b(?:readFileSync|writeFileSync|readdirSync|statSync|existsSync)\s*\(/, "Sync file I/O blocks the extension host for every extension. Use vscode.workspace.fs or fs/promises.", "ext"],
  ["WARN", /\b(?:execSync|spawnSync|execFileSync)\s*\(/, "Sync child process blocks the extension host. Use the async version.", "ext"],
  ["WARN", /workspace\.rootPath\b/, "workspace.rootPath is deprecated and wrong in multi-root workspaces. Use workspace.workspaceFolders.", "ext"],
  ["INFO", /require\(\s*["'](?:node:)?fs["']\)|from\s+["'](?:node:)?fs(?:\/promises)?["']/, "Node fs does not work in remote, virtual (vscode.dev) or web workspaces. Prefer vscode.workspace.fs with Uris.", "ext"],
  ["INFO", /\bconsole\.(?:log|debug)\s*\(/, "console.log is invisible to users. Use a LogOutputChannel: window.createOutputChannel(name, { log: true }).", "ext"],
  ["WARN", /retainContextWhenHidden\s*:\s*true/, "retainContextWhenHidden keeps the whole webview in memory. Save state with getState/setState instead, unless the view truly cannot be rebuilt.", "ext"],
  ["WARN", /@vscode\/webview-ui-toolkit/, "The Webview UI Toolkit is deprecated and archived. Use plain HTML with VS Code theme variables or @vscode-elements/elements.", "any"],
  ["WARN", /\bproposed\b.*vscode\.d\.ts|vscode\.proposed\./, "Proposed API: the Marketplace rejects extensions that use it.", "ext"],
  ["INFO", /lm\.selectChatModels\s*\(/, "Language Model API: handle an empty model list and LanguageModelError (no consent, quota) with a clear message.", "ext"],
];

const contributed = new Set((pkg.contributes?.commands ?? []).map((c) => c.command).filter(Boolean));
const registered = new Set();
let usesEnableScripts = false, hasCsp = false, hasLocalRoots = false, hasSubscriptionsPush = false, registersThings = false;

for (const file of code) {
  const rel = relative(root, file).split("\\").join("/");
  const where = isWebviewScript(rel) ? "web" : "ext";
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("*")) return;
    const ok = /\/\/\s*scan-ok:/.test(line);
    for (const [level, re, msg, scope] of rules) {
      if (scope !== "any" && scope !== where) continue;
      if (!re.test(line)) continue;
      if (ok && level !== "ERROR") continue;
      if (isTest(rel) && level !== "ERROR") continue; // tests may use sync fs, console, etc.
      add(level, rel, i + 1, msg);
    }
  });
  for (const m of text.matchAll(/registerCommand\(\s*["'`]([^"'`]+)["'`]/g)) registered.add(m[1]);
  if (/enableScripts\s*:\s*true/.test(text)) usesEnableScripts = true;
  if (/Content-Security-Policy/i.test(text)) hasCsp = true;
  if (/localResourceRoots/.test(text)) hasLocalRoots = true;
  if (/subscriptions\.push|disposables\.push|Disposable\.from/.test(text)) hasSubscriptionsPush = true;
  if (where === "ext" && !isTest(rel) && /\b(?:registerCommand|registerTreeDataProvider|createTreeView|createStatusBarItem|on(?:Did|Will)[A-Z]\w*\(|createFileSystemWatcher|register\w+Provider)\b/.test(text)) registersThings = true;
  if (where === "ext" && /export\s+(?:async\s+)?function\s+activate/.test(text)) {
    const body = text.slice(text.indexOf("function activate"));
    const head = body.slice(0, 1500);
    if (/await\s+[^;]*(?:findFiles|fetch\(|readFile|exec)/.test(head)) add("WARN", rel, null, "activate() awaits slow work (files, network, processes) before registering. Register first, then do the work lazily or in the background.");
  }
  // Webview HTML built in TS/JS
  if (/<script(?![^>]*\bnonce=)[^>]*>/.test(text) && /Content-Security-Policy/i.test(text) && /nonce-/.test(text)) add("WARN", rel, null, "A <script> tag without the nonce attribute will be blocked by your nonce CSP.");
  if (/\son[a-z]+\s*=\s*["']/.test(text) && /<(?:button|div|a|input|body)\b/.test(text) && where === "ext") add("WARN", rel, null, "Inline event handlers (onclick=) in webview HTML are blocked by a strict CSP. Add listeners in the script file.");
}

for (const file of html) {
  const rel = relative(root, file).split("\\").join("/");
  const text = readFileSync(file, "utf8");
  if (/Content-Security-Policy/i.test(text)) hasCsp = true;
  if (/\son[a-z]+\s*=\s*["']/.test(text)) add("ERROR", rel, null, "Inline event handlers are blocked by the webview CSP. Use addEventListener in a script file.");
  if (/<script(?![^>]*\bsrc=)[^>]*>\s*\S/.test(text)) add("WARN", rel, null, "Inline <script>. Move it to a file loaded with a nonce.");
  if (!/<html[^>]*\blang=/.test(text)) add("WARN", rel, null, 'Add <html lang="..."> so screen readers use the right language.');
  for (const m of text.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g)) add("WARN", rel, null, `Image without alt: ${m[0].slice(0, 60)}`);
}

// Project-level checks
if (usesEnableScripts && !hasCsp) add("ERROR", "(webview)", null, "Webview runs scripts but no Content-Security-Policy meta tag was found. Add default-src 'none' and a script nonce.");
if (usesEnableScripts && !hasLocalRoots) add("WARN", "(webview)", null, "Webview without localResourceRoots can load any file of the extension and workspace. Limit it to your media folder.");
if (registersThings && !hasSubscriptionsPush) add("WARN", "(extension)", null, "Commands, listeners or providers are registered but never pushed to context.subscriptions. They leak and run twice after reload.");
for (const id of contributed) if (code.length && !registered.has(id)) add("WARN", "package.json", null, `Command "${id}" is contributed but no registerCommand("${id}") was found: running it shows "command not found".`);

const order = { ERROR: 0, WARN: 1, INFO: 2 };
findings.sort((a, b) => order[a.level] - order[b.level]);
const errors = findings.filter((f) => f.level === "ERROR").length;
if (asJson) console.log(JSON.stringify({ root, files: code.length + html.length, findings }, null, 2));
else {
  for (const f of findings) console.log(`${f.level.padEnd(5)} ${f.file}${f.line ? ":" + f.line : ""}  ${f.message}`);
  const warns = findings.filter((f) => f.level === "WARN").length;
  console.log(`\nScanned ${code.length + html.length} file(s): ${errors} error(s), ${warns} warning(s), ${findings.length - errors - warns} info.`);
}
process.exit(errors ? 1 : 0);
