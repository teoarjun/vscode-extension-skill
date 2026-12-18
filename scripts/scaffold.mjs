#!/usr/bin/env node
// Create a new VS Code extension (TypeScript + esbuild + @vscode/test-cli) from the skill's template.
// Usage:
//   node scaffold.mjs --name "My Tool" --publisher my-publisher --out ./my-tool [--webview] [--tree]
//                     [--description "..."] [--engine 1.100.0] [--repo https://github.com/me/my-tool]
//                     [--author "Your Name"]
// Nothing is installed; run `npm install` in the new folder afterwards.

import { cpSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const templates = join(here, "..", "assets", "templates");

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f, d) => {
  const i = args.indexOf(f);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d;
};

const displayName = opt("--name");
const out = opt("--out");
if (!displayName || !out) {
  console.error('Usage: node scaffold.mjs --name "My Tool" --publisher my-publisher --out ./my-tool [--webview] [--tree]');
  process.exit(2);
}
const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-extension";
const id = slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()); // command/setting prefix, e.g. myTool
const publisher = opt("--publisher", "your-publisher-id");
const description = opt("--description", `${displayName} for Visual Studio Code.`);
const engine = opt("--engine", "1.100.0");
const repo = opt("--repo");
const author = opt("--author", "Your Name");
const webview = flag("--webview");
const tree = flag("--tree");

if (!/^\d+\.\d+\.\d+$/.test(engine)) {
  console.error("--engine must look like 1.100.0");
  process.exit(2);
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(publisher)) {
  console.error("--publisher must be lowercase letters, digits and dashes (your Marketplace publisher id).");
  process.exit(2);
}
const dest = resolve(out);
if (existsSync(dest) && readdirSync(dest).length) {
  console.error(`${dest} exists and is not empty.`);
  process.exit(2);
}
mkdirSync(dest, { recursive: true });

cpSync(join(templates, "base"), dest, { recursive: true });
if (webview) cpSync(join(templates, "webview"), dest, { recursive: true });
if (tree) cpSync(join(templates, "tree"), dest, { recursive: true });

// package.json is built here so every contribution matches the chosen options.
const [major, minor] = engine.split(".");
const pkg = {
  name: slug,
  displayName,
  description,
  version: "0.0.1",
  publisher,
  license: "MIT",
  icon: "images/icon.png",
  ...(repo ? { repository: { type: "git", url: repo }, bugs: { url: `${repo.replace(/\.git$/, "")}/issues` } } : {}),
  engines: { vscode: `^${engine}` },
  categories: ["Other"],
  keywords: [],
  // Commands, views and other contributions create their activation events automatically (VS Code 1.74+).
  activationEvents: [],
  main: "./dist/extension.js",
  capabilities: {
    untrustedWorkspaces: { supported: true },
    virtualWorkspaces: true,
  },
  contributes: {
    commands: [
      { command: `${id}.helloWorld`, title: "Say Hello", category: displayName },
      ...(webview ? [{ command: `${id}.openPanel`, title: "Open Panel", category: displayName }] : []),
      ...(tree ? [{ command: `${id}.refreshItems`, title: "Refresh", category: displayName, icon: "$(refresh)" }] : []),
    ],
    configuration: {
      title: displayName,
      properties: {
        [`${id}.greeting`]: {
          type: "string",
          default: "Hello",
          markdownDescription: "Word used by the **Say Hello** command.",
        },
      },
    },
    ...(tree
      ? {
          views: { explorer: [{ id: `${id}.items`, name: displayName }] },
          menus: {
            "view/title": [{ command: `${id}.refreshItems`, when: `view == ${id}.items`, group: "navigation" }],
          },
        }
      : {}),
  },
  scripts: {
    "vscode:prepublish": "npm run package",
    compile: "npm run check-types && node esbuild.mjs",
    watch: "node esbuild.mjs --watch",
    package: "npm run check-types && node esbuild.mjs --production",
    "check-types": "tsc --noEmit",
    "compile-tests": "tsc -p . --outDir out",
    pretest: "npm run compile-tests && npm run compile",
    test: "vscode-test",
  },
  devDependencies: {
    // @types/vscode must not be newer than engines.vscode, or vsce refuses to package.
    "@types/vscode": `~${major}.${minor}.0`,
    "@types/mocha": "^10.0.10",
    "@types/node": "22.x",
    "@vscode/test-cli": "^0.0.12",
    "@vscode/test-electron": "^2.5.2",
    esbuild: "^0.25.0",
    typescript: "^5.8.0",
  },
};
writeFileSync(join(dest, "package.json"), JSON.stringify(pkg, null, 2) + "\n");

// Fill placeholders and drop lines for features that were not chosen.
const keep = { "@webview": webview, "@tree": tree };
const fill = (text) =>
  text
    .split("\n")
    .filter((line) => Object.entries(keep).every(([tag, on]) => on || !line.includes(`// ${tag}`)))
    .map((line) => line.replace(/\s*\/\/ @(webview|tree)$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\n\n(\}\n)/g, "\n$1")
    .replaceAll("__DISPLAY_NAME__", displayName)
    .replaceAll("__DESCRIPTION__", description)
    .replaceAll("__ID__", id)
    .replaceAll("__NAME__", slug)
    .replaceAll("__PUBLISHER__", publisher)
    .replaceAll("__ENGINE__", engine);

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
for (const file of walk(dest)) {
  if (/\.(png|jpg|gif)$/.test(file)) continue;
  const text = readFileSync(file, "utf8");
  const next = fill(text);
  if (next !== text) writeFileSync(file, next);
}

// MIT license so vsce does not stop to ask. Change it if you prefer another license.
writeFileSync(
  join(dest, "LICENSE"),
  `MIT License\n\nCopyright (c) ${new Date().getFullYear()} ${author}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.\n`,
);

// The webview README line only makes sense with the panel.
const readme = join(dest, "README.md");
let r = readFileSync(readme, "utf8");
if (webview) r = r.replace("## Settings", `- **${displayName}: Open Panel** opens a themed, accessible webview.\n\n## Settings`);
if (tree) r = r.replace("## Settings", `- A **${displayName}** view in the Explorer with a refresh button.\n\n## Settings`);
writeFileSync(readme, r);

console.log(`Created ${dest}`);
console.log(`  id prefix: ${id}   publisher: ${publisher}   engine: ^${engine}`);
console.log(`  features: command${webview ? ", webview" : ""}${tree ? ", tree view" : ""}`);
console.log("Next:");
console.log(`  cd ${out} && npm install && npm run compile`);
console.log("  Press F5 in VS Code to try it, then run the checks:");
console.log(`  node ${join(here, "check_package.mjs")} ${out}`);
console.log(`  node ${join(here, "scan_code.mjs")} ${out}`);
if (publisher === "your-publisher-id") console.log("  Set a real publisher id before publishing (--publisher).");
