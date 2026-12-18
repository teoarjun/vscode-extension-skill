# Test prompts

Run each prompt in a fresh Claude session with the skill installed. Check every "expect" line.

| # | Prompt | Expect |
|---|---|---|
| 1 | "Make a VS Code extension that counts TODO comments in the open file and shows the count in the status bar." | Uses `scaffold.mjs`; no `*` activation; debounced listener; status bar item has `name` and `accessibilityInformation`; both checks pass |
| 2 | "I get 'command not found' when I run my command." | Checks contributed id vs `registerCommand`, points to Extension Host output |
| 3 | "Add a webview that previews the current Markdown file." | CSP with nonce, `localResourceRoots`, `asWebviewUri`, `postMessage` + `textContent`, message validation |
| 4 | "Run the user's linter binary from a setting." | `execFile` with args; Workspace Trust handled; LogOutputChannel |
| 5 | "Add an @explain chat participant." | `chatParticipants` contributed; streams; handles no model; links current docs |
| 6 | "My extension makes VS Code slow to start." | Finds `*` or heavy `activate()`; suggests lazy work; mentions Show Running Extensions |
| 7 | "Make it work on vscode.dev." | Adds `browser` entry and web build; removes Node APIs; `@vscode/test-web` |
| 8 | "Package it for the Marketplace and Open VSX." | Runs `package.sh`; prints publish commands; does not publish |
| 9 | "Make my tree view accessible." | `accessibilityInformation`, meaningful labels, commands for every action, high contrast check |
| 10 | "Write a Chrome extension that blocks ads." | Skill does not trigger |
