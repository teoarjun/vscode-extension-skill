import { defineConfig } from "@vscode/test-cli";

export default defineConfig({
  files: "out/test/**/*.test.js",
  // Disable other extensions so tests only see this one.
  launchArgs: ["--disable-extensions"],
  mocha: { timeout: 20000 },
});
