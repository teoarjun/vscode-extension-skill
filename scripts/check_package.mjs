#!/usr/bin/env node
// Lint a VS Code extension's package.json (the extension manifest) and project files
// for problems that break activation, make `vsce package` fail, or get rejected by
// the Visual Studio Marketplace or Open VSX.
// Usage: node check_package.mjs <extension-dir | package.json> [--json]
// Exit code 1 when any ERROR is found.

import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const arg = process.argv[2];
const asJson = process.argv.includes("--json");
if (!arg) {
  console.error("Usage: node check_package.mjs <extension-dir | package.json> [--json]");
  process.exit(2);
}
const pkgPath = statSync(resolve(arg)).isDirectory() ? join(resolve(arg), "package.json") : resolve(arg);
const root = dirname(pkgPath);
const findings = [];
const add = (level, key, message) => findings.push({ level, key, message });

let p;
try {
  p = JSON.parse(readFileSync(pkgPath, "utf8"));
} catch (e) {
  console.error(`ERROR package.json: cannot read or parse (${e.message})`);
  process.exit(1);
}

const semver = /^\d+\.\d+\.\d+$/;
const parseMin = (range) => {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(range ?? "");
  return m ? m.slice(1).map(Number) : null;
};
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

// Identity
for (const k of ["name", "publisher", "version"]) if (!p[k]) add("ERROR", k, "Required by vsce and the Marketplace.");
if (p.name && !/^[a-z0-9][a-z0-9-]*$/.test(p.name)) add("ERROR", "name", "Lowercase letters, digits and dashes only, no spaces.");
if (p.publisher && /your-publisher|^publisher$|example/i.test(p.publisher)) add("WARN", "publisher", "Placeholder publisher id. Create yours at marketplace.visualstudio.com/manage (and an Open VSX namespace).");
if (p.version && !semver.test(p.version)) add("ERROR", "version", "Must be major.minor.patch with numbers only. Pre-release tags like -beta are rejected; use `vsce publish --pre-release`.");
if (!p.displayName) add("WARN", "displayName", "Shown in the Marketplace and Extensions view. Add a readable name.");
if (!p.description) add("WARN", "description", "Add a one-line description; it is the search snippet.");
else if (p.description.length > 200) add("INFO", "description", "Long descriptions get cut in search results. Aim for under 200 characters.");

// Engine and types
const engineRange = p.engines?.vscode;
if (!engineRange) add("ERROR", "engines.vscode", 'Required, e.g. "^1.100.0".');
else if (engineRange === "*" || !parseMin(engineRange)) add("ERROR", "engines.vscode", 'Use a version range like "^1.100.0", not "*".');
const typesRange = p.devDependencies?.["@types/vscode"] ?? p.dependencies?.["@types/vscode"];
if (engineRange && typesRange && parseMin(engineRange) && parseMin(typesRange) && cmp(parseMin(typesRange), parseMin(engineRange)) > 0)
  add("ERROR", "@types/vscode", `${typesRange} is newer than engines.vscode ${engineRange}. vsce refuses to package; lower @types/vscode or raise the engine.`);
if (p.dependencies?.vscode || p.devDependencies?.vscode) add("ERROR", "vscode", 'The old "vscode" npm package is deprecated. Use @types/vscode and @vscode/test-electron.');
if (p.dependencies?.["@types/vscode"]) add("WARN", "@types/vscode", "Belongs in devDependencies.");
if (p.enabledApiProposals?.length) add("ERROR", "enabledApiProposals", "Proposed APIs only work in Insiders with a flag; the Marketplace rejects extensions that use them.");

// Entry points
if (!p.main && !p.browser) {
  const onlyDeclarative = p.contributes && !p.contributes.commands && !p.activationEvents?.length;
  add(onlyDeclarative ? "INFO" : "ERROR", "main", onlyDeclarative ? "No code entry point: fine for themes, snippets, grammars and keymaps." : 'Add "main" (Node) and/or "browser" (web) pointing to the built file.');
}
for (const k of ["main", "browser"]) {
  if (!p[k]) continue;
  const f = join(root, p[k]);
  if (!existsSync(f) && !existsSync(f + ".js")) add("WARN", k, `${p[k]} does not exist yet. Build first (npm run compile); vsce fails if it is missing.`);
  if (/(^|\/)src\/.*\.ts$/.test(p[k])) add("ERROR", k, "Point to the compiled JavaScript, not a .ts source file.");
}

// Activation
const act = p.activationEvents ?? [];
if (act.includes("*")) add("WARN", "activationEvents", '"*" starts the extension with every window and slows VS Code. Use specific events or "onStartupFinished".');
const enginesMin = parseMin(engineRange);
if (enginesMin && cmp(enginesMin, [1, 74, 0]) >= 0) {
  const implied = act.filter((e) => /^onCommand:|^onView:|^onLanguage:|^onCustomEditor:|^onAuthenticationRequest:/.test(e));
  if (implied.length) add("INFO", "activationEvents", `${implied.join(", ")}: generated automatically from contributes since VS Code 1.74. You can remove them.`);
}
if (p.main && !act.length && !p.contributes) add("WARN", "activationEvents", "No activation events and no contributions: the code will never run.");

// Marketplace presentation
const validCategories = ["AI", "Azure", "Chat", "Data Science", "Debuggers", "Education", "Extension Packs", "Formatters", "Keymaps", "Language Packs", "Linters", "Machine Learning", "Notebooks", "Other", "Programming Languages", "SCM Providers", "Snippets", "Testing", "Themes", "Visualization"];
for (const c of p.categories ?? []) if (!validCategories.includes(c)) add("WARN", "categories", `"${c}" is not a known Marketplace category. Known: ${validCategories.join(", ")}.`);
if (!p.categories?.length) add("INFO", "categories", "Add one or more categories so people can find the extension.");
if ((p.keywords ?? []).length > 30) add("ERROR", "keywords", "30 keywords max; vsce refuses more.");
if (!(p.keywords ?? []).length) add("INFO", "keywords", "Add a few search keywords (up to 30).");
if (!p.icon) add("WARN", "icon", "Add a 128x128 (or 256x256) PNG icon; extensions without one rank lower.");
else {
  if (/\.svg$/i.test(p.icon)) add("ERROR", "icon", "SVG icons are rejected by the Marketplace. Use PNG.");
  const iconFile = join(root, p.icon);
  if (!existsSync(iconFile)) add("ERROR", "icon", `${p.icon} does not exist.`);
  else {
    const b = readFileSync(iconFile);
    if (b.length > 24 && b.toString("ascii", 1, 4) === "PNG") {
      const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
      if (w < 128 || h < 128) add("WARN", "icon", `Icon is ${w}x${h}. Use at least 128x128.`);
      if (w !== h) add("WARN", "icon", `Icon is ${w}x${h}. Use a square image.`);
    }
  }
}
if (!p.repository) add("WARN", "repository", "vsce warns without it and the Marketplace shows no source link. Add the GitHub URL.");
if (!p.license) add("WARN", "license", 'Add "license" (e.g. "MIT") and a LICENSE file; vsce asks interactively otherwise.');
else if (!["LICENSE", "LICENSE.md", "LICENSE.txt", "license", "license.md"].some((f) => existsSync(join(root, f)))) add("WARN", "LICENSE", "No LICENSE file next to package.json; vsce will ask about it.");

const readmePath = join(root, "README.md");
if (!existsSync(readmePath)) add("ERROR", "README.md", "Missing. The Marketplace page is built from it.");
else {
  const readme = readFileSync(readmePath, "utf8");
  if (/This is the README for your extension/i.test(readme)) add("ERROR", "README.md", "Still the generator text. vsce refuses to package it.");
  for (const m of readme.matchAll(/!\[[^\]]*\]\((http:\/\/[^)]+)\)/g)) add("ERROR", "README.md", `Image over http: ${m[1]}. The Marketplace needs https.`);
  for (const m of readme.matchAll(/!\[[^\]]*\]\(([^)]+\.svg)\)/gi)) if (!/img\.shields\.io|badgen\.net|github\.com\/.*\/badge\.svg|travis-ci|codecov\.io|vsmarketplacebadges/.test(m[1])) add("ERROR", "README.md", `SVG image ${m[1]}: only SVGs from trusted badge services are allowed.`);
  if (readme.length < 300) add("INFO", "README.md", "Short README. Add features, a screenshot or GIF, settings and requirements.");
}
if (!existsSync(join(root, ".vscodeignore")) && !p.files) add("WARN", ".vscodeignore", 'Missing (and no "files" field). The .vsix will ship src/, node_modules and tests.');
if (!existsSync(join(root, "CHANGELOG.md"))) add("INFO", "CHANGELOG.md", "Add one; the Marketplace shows it as a tab.");

// Contributions
const c = p.contributes ?? {};
const commandIds = new Set();
for (const [i, cmd] of (c.commands ?? []).entries()) {
  if (!cmd.command) add("ERROR", `contributes.commands[${i}]`, "Missing command id.");
  else commandIds.add(cmd.command);
  if (!cmd.title) add("ERROR", `contributes.commands[${i}]`, `${cmd.command ?? "command"} has no title.`);
  if (!cmd.category) add("INFO", `contributes.commands[${i}]`, `${cmd.command}: add a "category" so it groups in the Command Palette.`);
  if (cmd.command && p.name && !cmd.command.includes(".")) add("WARN", `contributes.commands[${i}]`, `${cmd.command}: prefix ids with your extension name (e.g. myTool.doThing) to avoid clashes.`);
}
const known = (id) => commandIds.has(id) || /^(workbench|editor|vscode|git|explorer|search|notebook|testing)\./.test(id);
for (const [menu, items] of Object.entries(c.menus ?? {})) {
  for (const it of items ?? []) if (it.command && !known(it.command)) add("ERROR", `contributes.menus.${menu}`, `Unknown command "${it.command}". Add it to contributes.commands.`);
}
for (const [i, kb] of (c.keybindings ?? []).entries()) {
  if (kb.command && !known(kb.command.replace(/^-/, ""))) add("WARN", `contributes.keybindings[${i}]`, `Command "${kb.command}" is not contributed by this extension.`);
  if (!kb.key && !kb.mac) add("ERROR", `contributes.keybindings[${i}]`, "Missing key.");
}
const confs = Array.isArray(c.configuration) ? c.configuration : c.configuration ? [c.configuration] : [];
for (const conf of confs) {
  for (const [key, prop] of Object.entries(conf.properties ?? {})) {
    if (!prop.description && !prop.markdownDescription) add("WARN", `configuration.${key}`, "Add a description; the Settings UI shows it.");
    if (!prop.type && !prop.enum && !prop.$ref) add("WARN", `configuration.${key}`, "Add a type.");
    if (/token|password|secret|apikey|api_key/i.test(key)) add("ERROR", `configuration.${key}`, "Never keep secrets in settings (they sync in plain text). Use context.secrets (SecretStorage).");
  }
}
const containers = new Set(["explorer", "scm", "debug", "test", "remote", ...Object.values(c.viewsContainers ?? {}).flat().map((v) => v.id)]);
for (const [container, views] of Object.entries(c.views ?? {})) {
  if (!containers.has(container)) add("WARN", `contributes.views.${container}`, "Unknown view container. Declare it in contributes.viewsContainers.");
  for (const v of views) if (!v.id || !v.name) add("ERROR", `contributes.views.${container}`, "Each view needs id and name.");
}
for (const [kind, list] of Object.entries(c.viewsContainers ?? {})) for (const vc of list) if (vc.icon && !/^\$\(/.test(vc.icon) && !existsSync(join(root, vc.icon))) add("ERROR", `viewsContainers.${kind}`, `Icon ${vc.icon} does not exist.`);

// Trust and remote
if (!p.capabilities?.untrustedWorkspaces) add("INFO", "capabilities.untrustedWorkspaces", 'Declare Restricted Mode support ({ "supported": true | "limited" | false }). Without it the extension is disabled in untrusted folders.');
if (p.extensionDependencies?.length) add("INFO", "extensionDependencies", `Installs ${p.extensionDependencies.join(", ")} too. Keep only what is required.`);

// Output
const order = { ERROR: 0, WARN: 1, INFO: 2 };
findings.sort((a, b) => order[a.level] - order[b.level]);
const errors = findings.filter((f) => f.level === "ERROR").length;
if (asJson) console.log(JSON.stringify({ file: pkgPath, findings }, null, 2));
else {
  for (const f of findings) console.log(`${f.level.padEnd(5)} ${f.key}: ${f.message}`);
  const warns = findings.filter((f) => f.level === "WARN").length;
  console.log(`\n${pkgPath}: ${errors} error(s), ${warns} warning(s), ${findings.length - errors - warns} info.`);
}
process.exit(errors ? 1 : 0);
