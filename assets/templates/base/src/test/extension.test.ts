import * as assert from "node:assert";
import * as vscode from "vscode";

const EXTENSION_ID = "__PUBLISHER__.__NAME__";

suite("__DISPLAY_NAME__", () => {
  test("extension is present", () => {
    assert.ok(vscode.extensions.getExtension(EXTENSION_ID), `${EXTENSION_ID} not found`);
  });

  test("activates and registers its commands", async () => {
    await vscode.extensions.getExtension(EXTENSION_ID)?.activate();
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes("__ID__.helloWorld"), "__ID__.helloWorld is not registered");
  });

  test("hello command runs without throwing", async () => {
    await vscode.commands.executeCommand("__ID__.helloWorld");
  });
});
