# Accessibility

VS Code itself is keyboard- and screen-reader-accessible. An extension keeps that only if it uses built-in UI or does the work in its webviews.

## Built-in UI

1. Prefer QuickPick, InputBox, TreeView, notifications and status bar items: they are accessible by default.
2. Every command reachable from the Command Palette; every view action has a command and can get a keybinding.
3. Tree items: set a `label` that makes sense alone; add `accessibilityInformation: { label, role }` when the visual label relies on icons or color.
4. Status bar items: set `name` (shown in the status bar context menu) and `accessibilityInformation`.
5. Never use color or an icon alone to show state; add text in the `description` or `tooltip`.
6. Diagnostics: write messages that make sense when read aloud ("Missing return type", not "✗ type").
7. Use `ThemeIcon` and `ThemeColor` so icons follow high contrast themes.

## Webviews

1. `<html lang="en">` and a meaningful `<title>`.
2. Native elements (`<button>`, `<input>`, `<label for>`) before ARIA. Every input has a label.
3. Everything works with the keyboard: Tab order follows the visual order; no keyboard traps; Escape closes popups.
4. Visible focus: `outline: 1px solid var(--vscode-focusBorder)` on `:focus-visible`.
5. Status and results announced with `role="status"` or `aria-live="polite"`.
6. Images: `alt` text; decorative images `alt=""`.
7. Colors from theme variables only; test in "Dark High Contrast" and "Light High Contrast".
8. Respect `prefers-reduced-motion`.
9. Test with a screen reader (NVDA on Windows, VoiceOver on macOS) and VS Code's **Accessibility Help** (Alt+F1 in editors).

## Quick test list

| Check | How |
|---|---|
| Keyboard only | Unplug the mouse; run every feature |
| Screen reader | NVDA/VoiceOver: does each control say its name and role? |
| High contrast | Switch theme; nothing disappears |
| Zoom | View: Zoom In ×3; webview layout still works |
| axe | In Webview DevTools, run axe-core on the page (`axe.run()` from the console) |
