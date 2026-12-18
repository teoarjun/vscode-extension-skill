# Contribution points (package.json → contributes)

## Commands

```json
"commands": [
  { "command": "myTool.formatTable", "title": "Format Table", "category": "My Tool", "icon": "$(table)", "enablement": "editorLangId == markdown" }
]
```

1. Id: `<extensionId>.<verb><Thing>`, camelCase, unique.
2. `title` is what users search; `category` groups them as "My Tool: Format Table".
3. Register every contributed id in `activate()` with `commands.registerCommand`; otherwise users see "command not found".
4. Hide commands that make no sense in the palette:
   ```json
   "menus": { "commandPalette": [{ "command": "myTool.refreshItems", "when": "false" }] }
   ```

## Menus

Common places: `editor/context`, `editor/title`, `explorer/context`, `view/title`, `view/item/context`, `scm/title`, `commandPalette`. `group: "navigation"` puts an icon button in a title bar. Order inside a group with `"group": "1_modify@2"`.

## Keybindings

```json
"keybindings": [{ "command": "myTool.formatTable", "key": "ctrl+alt+t", "mac": "cmd+alt+t", "when": "editorTextFocus && editorLangId == markdown" }]
```

Check the default keymap first (Keyboard Shortcuts editor, search the key) so you do not take over a common shortcut. Always scope with `when`.

## when clauses

Use built-in contexts (`editorLangId`, `resourceExtname`, `view`, `viewItem`, `config.myTool.enabled`, `isWorkspaceTrusted`) or your own: `commands.executeCommand("setContext", "myTool.hasItems", true)`.

## Settings

```json
"configuration": {
  "title": "My Tool",
  "properties": {
    "myTool.maxItems": { "type": "number", "default": 50, "minimum": 1, "markdownDescription": "Maximum items in the **My Tool** view.", "scope": "resource" }
  }
}
```

1. Prefix every key with the extension id.
2. Always give `type`, `default` and a description. Use `enum` + `enumDescriptions` for choices.
3. `scope`: `application`, `machine`, `window` (default), `resource` (per folder), `language-overridable`.
4. Read with `workspace.getConfiguration("myTool").get("maxItems")` and react to `workspace.onDidChangeConfiguration(e => e.affectsConfiguration("myTool"))`.
5. Never put tokens or passwords in settings: they sync in plain text. Use `context.secrets`.

## Views

```json
"viewsContainers": { "activitybar": [{ "id": "myTool", "title": "My Tool", "icon": "media/activity.svg" }] },
"views": { "myTool": [{ "id": "myTool.items", "name": "Items" }] },
"viewsWelcome": [{ "view": "myTool.items", "contents": "No items yet.\n[Add Item](command:myTool.addItem)" }]
```

The activity bar icon is a 24x24 monochrome SVG (views can use SVG; only the Marketplace icon must be PNG). Use `viewsWelcome` for empty states instead of an empty tree.

## Other useful points

`walkthroughs` (Get Started page), `snippets`, `languages` + `grammars`, `themes`, `iconThemes`, `customEditors`, `notebooks`, `taskDefinitions`, `problemMatchers`, `jsonValidation`, `chatParticipants`, `languageModelTools`, `mcpServerDefinitionProviders` (see [ai-features.md](ai-features.md)).
