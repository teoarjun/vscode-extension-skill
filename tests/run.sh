#!/usr/bin/env bash
# Self-test for the skill's scripts.
# Usage: bash tests/run.sh          fast checks (no network)
#        bash tests/run.sh --full   also npm install, compile and package a real .vsix (needs npm registry access)
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
skill="$(cd "$here/.." && pwd)"
scripts="$skill/scripts"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
pass=0; fail=0
ok() { echo "PASS $1"; pass=$((pass+1)); }
bad() { echo "FAIL $1"; fail=$((fail+1)); }

for f in "$scripts"/*.mjs; do node --check "$f" && ok "syntax $(basename "$f")" || bad "syntax $(basename "$f")"; done
bash -n "$scripts/package.sh" && ok "syntax package.sh" || bad "syntax package.sh"

for variant in "basic:" "webview:--webview" "tree:--tree" "all:--webview --tree"; do
  name="${variant%%:*}"; flags="${variant#*:}"
  # shellcheck disable=SC2086
  node "$scripts/scaffold.mjs" --name "Test $name" --publisher tester --author Tester --repo https://github.com/tester/x --out "$tmp/$name" $flags >/dev/null
  if node "$scripts/check_package.mjs" "$tmp/$name" >/dev/null; then ok "check_package $name: no errors"; else bad "check_package $name"; fi
  if node "$scripts/scan_code.mjs" "$tmp/$name" >/dev/null; then ok "scan_code $name: no errors"; else bad "scan_code $name"; fi
  out=$(node "$scripts/scan_code.mjs" "$tmp/$name")
  echo "$out" | grep -q "0 warning(s)" && ok "scan_code $name: no warnings" || { bad "scan_code $name: warnings"; echo "$out"; }
done
grep -q "__" "$tmp/all/src/extension.ts" && bad "placeholders left in extension.ts" || ok "placeholders filled"
grep -q "@webview" "$tmp/basic/src/extension.ts" && bad "webview lines left in basic" || ok "basic has no webview code"

# The bad fixture must fail both checks with the expected problems.
set +e
pkg_out=$(node "$scripts/check_package.mjs" "$here/fixtures/bad-extension"); pkg_code=$?
scan_out=$(node "$scripts/scan_code.mjs" "$here/fixtures/bad-extension"); scan_code=$?
set -e
[ $pkg_code -eq 1 ] && ok "check_package bad fixture exits 1" || bad "check_package bad fixture exit $pkg_code"
[ $scan_code -eq 1 ] && ok "scan_code bad fixture exits 1" || bad "scan_code bad fixture exit $scan_code"
for want in "version: Must be" "engines.vscode: Use a version range" "icon: SVG" "enabledApiProposals" "README.md: Still the generator" "Image over http" "has no title" 'Unknown command "bad.ghost"' "bad.apiToken" '"*" starts' "old \"vscode\" npm package" "point to the compiled|Point to the compiled"; do
  echo "$pkg_out" | grep -qE "$want" && ok "package finds: $want" || bad "package misses: $want"
done
for want in "Hard-coded secret" "eval()" "rootPath" "Sync file I/O" "Sync child process" "shell: true" "command injection" "retainContextWhenHidden" "vscode-resource" "innerHTML" "Content-Security-Policy" "context.subscriptions" "bad.missing" "awaits slow work" "Inline event handlers"; do
  echo "$scan_out" | grep -qF "$want" && ok "scan finds: $want" || bad "scan misses: $want"
done

if [ "${1:-}" = "--full" ]; then
  (cd "$tmp/all" && npm install --no-audit --no-fund --silent && npm run compile --silent && npm run compile-tests --silent) && ok "full: install + compile + compile-tests" || bad "full: build"
  bash "$scripts/package.sh" "$tmp/all" "$tmp/vsix" >/dev/null && ls "$tmp/vsix"/*.vsix >/dev/null && ok "full: .vsix packaged" || bad "full: package"
fi

echo
echo "$pass passed, $fail failed"
[ $fail -eq 0 ]
