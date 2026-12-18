# Packaging and publishing

The skill's `package.sh` builds and checks the `.vsix`. Publishing is always a step the author runs themselves.

## One-time setup

1. Create a publisher at https://marketplace.visualstudio.com/manage (sign in with a Microsoft account). The publisher id goes in `package.json` → `publisher`.
2. Create an Azure DevOps Personal Access Token with scope **Marketplace → Manage**, organization **All accessible organizations**. Store it as a CI secret (`VSCE_PAT`), never in the repo.
3. For Open VSX (VSCodium, Cursor, Windsurf, Gitpod and others use it): sign in at https://open-vsx.org with GitHub, sign the publisher agreement, create a token, then `npx ovsx create-namespace <publisher> -p <token>` once.

## Before every release

1. `bash scripts/package.sh <dir>`: scan, build, check, package. Zero errors.
2. Version is plain `major.minor.patch`. Marketplace rejects `1.0.0-beta`.
3. CHANGELOG.md has an entry for the version.
4. README images use https URLs (relative paths are rewritten only if `repository` is set).
5. Install the `.vsix` locally: `code --install-extension my-ext-1.2.0.vsix`, then try the main commands.

## Publish

```bash
npx @vscode/vsce publish --packagePath my-ext-1.2.0.vsix      # needs VSCE_PAT in the environment
npx ovsx publish my-ext-1.2.0.vsix -p "$OVSX_PAT"
```

## Pre-release channel

Marketplace has no semver pre-release tags. Convention: odd minor = pre-release (`1.3.x`), even minor = stable (`1.4.x`). Package with `--pre-release` and publish with `vsce publish --pre-release`. Users opt in with "Switch to Pre-Release Version".

## Platform-specific builds

Only when you ship native binaries: `vsce package --target win32-x64 linux-x64 darwin-arm64 ...`, one `.vsix` per target.

## Release from CI (tag push)

```yaml
on: { push: { tags: ["v*"] } }
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: xvfb-run -a npm test
      - run: npx @vscode/vsce package --no-dependencies --out ext.vsix
      - run: npx @vscode/vsce publish --packagePath ext.vsix
        env: { VSCE_PAT: "${{ secrets.VSCE_PAT }}" }
      - run: npx ovsx publish ext.vsix -p "${{ secrets.OVSX_PAT }}"
```

## Marketplace listing quality

1. `displayName` says what it does; `description` is one sentence with the main keyword.
2. Icon: PNG, 128x128 minimum (256x256 looks sharp), no transparency issues on dark backgrounds.
3. Up to 30 `keywords`; pick real search terms.
4. README: one GIF of the main flow near the top, a "Features" list, "Settings" table, "Commands" table.
5. `galleryBanner.color` and `theme` for the header strip.
6. `qna: "marketplace"` or a link to GitHub Discussions; `bugs.url` to Issues.
