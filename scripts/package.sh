#!/usr/bin/env bash
# Check, build and package a VS Code extension into a .vsix. Publishes nothing.
# Usage: bash package.sh <extension-dir> [out-dir] [--pre-release]
# Needs Node 20+ and the extension's npm dependencies installed (npm install).
set -euo pipefail

src="${1:?Usage: bash package.sh <extension-dir> [out-dir] [--pre-release]}"
out="${2:-./dist-vsix}"
pre=""
for a in "$@"; do [ "$a" = "--pre-release" ] && pre="--pre-release"; done
[ "$out" = "--pre-release" ] && out="./dist-vsix"

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
src="$(cd "$src" && pwd)"
mkdir -p "$out"
out="$(cd "$out" && pwd)"

if [ ! -d "$src/node_modules" ]; then
  echo "node_modules is missing. Run: (cd $src && npm install)" >&2
  exit 1
fi

# 1. Source checks first: cheaper than a failed package.
node "$here/scan_code.mjs" "$src"

# 2. Build (vscode:prepublish runs again inside vsce, which is fine).
(cd "$src" && npm run --if-present package)

# 3. Manifest checks after the build, so "main" exists.
node "$here/check_package.mjs" "$src"

read -r name version < <(node -e 'const p=require(process.argv[1]); console.log(p.name, p.version)' "$src/package.json")
vsix="$out/$name-$version.vsix"

# 4. Package. --no-dependencies is right for bundled extensions (esbuild/webpack).
bundled=$(node -e 'const p=require(process.argv[1]); console.log(/esbuild|webpack|rollup|tsup/.test(JSON.stringify(p.scripts||{})) ? "yes" : "no")' "$src/package.json")
deps=""
[ "$bundled" = "yes" ] && deps="--no-dependencies"
(cd "$src" && npx --yes @vscode/vsce@3 package $deps $pre --out "$vsix")

# 5. Show what went in, so dev files never ship by accident.
echo
echo "Files in $vsix:"
unzip -l "$vsix" | awk 'NR>3 {print $4}' | grep -v '^$' | grep -v -- '----' | sed 's/^/  /'
size=$(du -k "$vsix" | cut -f1)
echo
echo "Size: ${size} KB"
if unzip -l "$vsix" | grep -qE 'extension/(src/|node_modules/|out/test/|\.vscode-test)'; then
  echo "WARN: source, tests or node_modules are inside the .vsix. Fix .vscodeignore." >&2
fi
echo
echo "Try it:   code --install-extension $vsix"
echo "Publish (only when you are ready, needs your own tokens):"
echo "  npx @vscode/vsce publish --packagePath $vsix        # Visual Studio Marketplace (VSCE_PAT)"
echo "  npx ovsx publish $vsix -p \$OVSX_PAT                # Open VSX (VSCodium, Cursor, Windsurf, Gitpod)"
