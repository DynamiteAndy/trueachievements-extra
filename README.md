# [Unofficial Addon] TrueAchievements Extra 

[![Latest Version](https://img.shields.io/github/v/release/DynamiteAndy/trueachievements-extra)](https://github.com/DynamiteAndy/trueachievements-extra/releases/latest)
[![codecov](https://codecov.io/gh/DynamiteAndy/trueachievements-extra/graph/badge.svg?token=27NBZX1HL4)](https://codecov.io/gh/DynamiteAndy/trueachievements-extra)
[![Github Actions](https://github.com/DynamiteAndy/trueachievements-extra/actions/workflows/ci.yml/badge.svg)](https://github.com/DynamiteAndy/trueachievements-extra/actions/workflows/ci.yml)
[![AI Assisted](https://www.aihonestybadge.com/badges/ai-assisted-small.svg)](https://www.aihonestybadge.com)

This is an unofficial addon for TrueAchievements. It runs in your browser through the [Tampermonkey](https://www.tampermonkey.net/) extension.

## Installation

### On your computer

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser.
2. In Chrome, Edge, Brave, Opera and similar browsers, open Tampermonkey's details on the extensions page and turn on **Allow User Scripts**. If you don't see it, turn on **Developer mode** on the extensions page instead. Firefox doesn't need this step.
3. Open [trueachievements-extras.min.user.js](https://github.com/DynamiteAndy/trueachievements-extra/releases/latest/download/trueachievements-extras.min.user.js) and click **Install**.
4. Open TrueAchievements and click the wrench at the top of the page to choose your settings.

### On your Android phone or tablet

Use Firefox, as Chrome on Android doesn't support Tampermonkey.

1. Install [Firefox](https://play.google.com/store/apps/details?id=org.mozilla.firefox), then open it and add [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/).
2. In Firefox, open [trueachievements-extras.min.user.js](https://github.com/DynamiteAndy/trueachievements-extra/releases/latest/download/trueachievements-extras.min.user.js) and tap **Install**.
3. Open TrueAchievements and tap the wrench at the top of the page to choose your settings.

### Updates and other versions

Tampermonkey updates the addon for you. The [Releases page](https://github.com/DynamiteAndy/trueachievements-extra/releases) lists every version and what changed in it.

If you'd like to read the code, install [trueachievements-extras.user.js](https://github.com/DynamiteAndy/trueachievements-extra/releases/latest/download/trueachievements-extras.user.js) instead. It's the same addon, just not minified.

# Developer Guide
Requires: [Node](https://nodejs.org/en/) at the version in `.nvmrc`, [pnpm](https://pnpm.io/) at the version in `package.json`'s `packageManager`, [Tampermonkey](http://tampermonkey.net/) and a code editor such as [Visual Studio Code](https://code.visualstudio.com/) or any alternative.

## Developing
- `pnpm i`
- `pnpm start` (builds the dev script and rebuilds it on every save), or `pnpm run build:dev` for a one-off build

Checks (CI runs both, then the prod build, on pull requests and pushes to `main`):
- `pnpm run lint` (formatting, lint and the type check)
- `pnpm vitest run` (all the specs; `--project pure`, `page` or `repo` for one group)

Install `trueachievements-extras.dev.user.js` from dist and add it to Tampermonkey, this will fetch the userscript from your local machine.
This requires Tampermonkey to be given the "Allow access to file URLs" permission on chrome. Only one copy of the script runs on a page: the first to start, in Tampermonkey's order. So put the dev script above the release one, or disable the release script; a dev build that starts second says so in a toast.

In Firefox, install `trueachievements-extras.dev.firefox.user.js` instead, and keep `node test/tools/browser/serve-dev.ts` running while you test: Firefox extensions can't read local files, so that script loads the build from it.

### Versioning
To release, bump the version in package.json in your pull request, complying with [semver](http://semver.org/) (MAJOR.MINOR.PATCH). Add its `## <version>` section first in [CHANGELOG.md](CHANGELOG.md) too: its notes become the release's, and the pull request fails without them. The rest is automatic: CI builds the release scripts, and publishes them as a GitHub Release once the pull request is merged into main. Don't build or commit dist yourself.

```text
Pull request bumps the version in package.json
 │
 ▼
Build Release Dist: build job (read-only token)
 ├─ version unchanged ───────────────────────────► nothing to build
 ├─ version already tagged ──────────────────────► fails: bump to a version not released yet
 └─ pnpm run build:release, dist/*.js kept as an artifact
     │
     ▼
Build Release Dist: publish job (write token, runs no project code)
 ├─ artifact isn't just the two release scripts ─► fails, committing nothing
 ├─ scripts unchanged ───────────────────────────► nothing to commit
 └─ commits them to the branch, starts CI on that commit
     │
     ▼
CI passes, merged into main
 │
 ▼
Release: check job (read-only token)
 ├─ version already tagged ──────────────────────► nothing to release
 ├─ no CHANGELOG section for the version ────────► fails
 ├─ dist claims this version, but not its build ─► fails: bump again in a new pull request
 └─ pnpm run build:release, kept with the version's notes
     │
     ▼
Release: release job (write token, runs no project code)
 └─ publishes GitHub Release v<version>, tagged and marked Latest ──► users get the update
```

Only the jobs that write hold a write token, and they run none of the project's code (no install or build), so nothing a dependency runs can push. On the dist commit, the pull request's own workflows show as waiting for approval: leave them, as CI has already been started there (a cleanup job deletes them).
