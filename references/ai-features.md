# AI features in VS Code extensions

These APIs move fast. Before writing code, check the current docs at https://code.visualstudio.com/api/extension-guides/ai/ai-extensibility-overview and match `engines.vscode` to the API version you use. Proposed APIs (`enabledApiProposals`) cannot be published to the Marketplace.

## Pick the approach

| Goal | API |
|---|---|
| Let the user's chosen model (Copilot or others) do work inside your command | Language Model API: `vscode.lm.selectChatModels()` + `model.sendRequest()` |
| An `@name` assistant users talk to in the Chat view | Chat participant: `contributes.chatParticipants` + `vscode.chat.createChatParticipant()` |
| Give agent mode a tool it can call (run a check, query your service) | Language model tool: `contributes.languageModelTools` + `vscode.lm.registerTool()` |
| Ship an MCP server with the extension | `contributes.mcpServerDefinitionProviders` + `vscode.lm.registerMcpServerDefinitionProvider()` |

## Language Model API pattern

```ts
const [model] = await vscode.lm.selectChatModels({ vendor: "copilot", family: "gpt-4o" });
if (!model) { vscode.window.showWarningMessage("No language model is available."); return; }
const messages = [vscode.LanguageModelChatMessage.User(`Explain this code:\n${text}`)];
try {
  const res = await model.sendRequest(messages, {}, token);
  for await (const chunk of res.text) out.append(chunk);
} catch (e) {
  if (e instanceof vscode.LanguageModelError) { /* NoPermissions, Blocked, NotFound */ }
}
```

1. Call it only from a user action. The first request shows a consent dialog.
2. Always handle "no model" and `LanguageModelError`; users without Copilot exist.
3. Pass the `CancellationToken` and stream the output.
4. Send the smallest context that works; respect `model.maxInputTokens` (`model.countTokens`).

## Tools for agent mode

1. In `package.json`: `name`, `displayName`, `modelDescription` (what the model reads to decide when to call it), `inputSchema` (JSON Schema), `canBeReferencedInPrompt`, `toolReferenceName`.
2. Implement `prepareInvocation` to show a confirmation message for anything that changes files or runs commands.
3. Validate the input the model sends; it is untrusted, like webview messages.
4. Return `LanguageModelToolResult` with `LanguageModelTextPart`s; keep results short.

## Bring your own API key

If the extension calls a provider directly (Anthropic, OpenAI), store the key with `context.secrets.store()`, ask for it with `showInputBox({ password: true })`, and never log it or put it in settings.
