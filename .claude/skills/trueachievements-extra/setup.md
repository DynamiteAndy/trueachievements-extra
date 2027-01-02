# Setup: Node, pnpm and dependencies

The project needs **Node 26.13.1** (`.nvmrc`, which CI reads; `engines.node` in package.json is the minimum, `>=`, enforced at install by `engineStrict: true` in `pnpm-workspace.yaml`: a wrong Node fails `pnpm install` with `ERR_PNPM_UNSUPPORTED_ENGINE`) and **pnpm 12.31.0** (`packageManager`; `devEngines.packageManager`, with `onFail: "error"`, makes npm refuse to install).

## 0. First time on a machine (a new developer)

1. **Node and pnpm** at the pinned versions, installed outside `AppData` if the agent runs in the Claude desktop app (section 1), then `pnpm install` (section 2).
2. **A dev build and the dev script:** `pnpm run build:dev`, then install `dist/trueachievements-extras.dev.user.js` in Tampermonkey (in Chrome). It `@require`s the local `dist/trueachievements-extras.debug.js` by a `file://` path, so allow Tampermonkey access to file URLs (Chrome's extension details: "Allow access to file URLs"). Only the first copy of the script to start on a page runs (`src/claim-page.ts`), in Tampermonkey's order: put the dev script above the release ones, or disable them. A dev build starting second shows a toast naming the copy that runs instead. Reinstall the dev script whenever `build/metadata.ts` changes (SKILL.md).
3. **For live checks:** Claude in Chrome in that Chrome, signed in to TrueAchievements; the Preact DevTools extension (dev builds hand it the hook, page-map.md → "Switching states").
4. **A signed-out test browser** (for signed-out checks, live-site.md → "Opening a page"): a Chromium browser other than your TrueAchievements one (Edge comes with Windows), never signed in to TrueAchievements. In it:
   - allow extensions from other stores if it asks;
   - install Claude in Chrome and sign in with the same Claude account;
   - install Tampermonkey and, in its extension details, turn on "Allow access to file URLs" and "Allow user scripts" (or the browser's developer mode); open `file:///<repo>/dist/trueachievements-extras.dev.user.js` and install it;
   - install Preact DevTools with site access set to all sites (otherwise its hook never reaches the page, and component states can't be switched there).

   It then shows as a second browser in `list_connected_browsers`: note its device id in local.md.
5. **Firefox** (optional; the user does these checks, an agent can't: live-site.md → "Checking in Firefox"). Its extensions can't read `file://` addresses, so the build is served from this machine instead. In the user's own Firefox, with Tampermonkey installed:
   - run `node test/tools/browser/serve-dev.ts` and leave it running during the checks ([serve-dev.ts](../../../test/tools/browser/serve-dev.ts));
   - install `dist/trueachievements-extras.dev.firefox.user.js`: paste it into a new Tampermonkey script, or open `http://localhost:8788/trueachievements-extras.dev.firefox.user.js`. The dev build writes it beside the Chrome one, with the server's address as its `@require`. Reinstall it whenever `build/metadata.ts` changes;
   - in Tampermonkey's settings, set Config mode to Advanced and Externals → Update Interval to Always, otherwise it keeps running its saved copy of the build after a rebuild. The server prints a line each time the build is fetched: no line after a reload means the saved copy ran.
6. **ffmpeg** (optional, for recording an issue as real video: [live-site.md](live-site.md) → "Recording and capturing an issue"), anywhere on the PATH or noted in local.md.
7. **local.md:** copy [local.example.md](local.example.md) to `local.md` (git-ignored) and fill in your account, site settings and machine; the agent offers to do this with you if it's missing.

## 1. Node and pnpm

Once set up, agent shells (Bash and PowerShell) should resolve `node` and `pnpm` to the same install as the user's terminal (where that is on this machine: local.md → Machine). Check `node -v` (expect `v26.13.1`) and `pnpm -v` (expect `12.31.0`). Inside the repo a different pnpm stops with an error (`devEngines.packageManager.onFail: "error"`, the maintainer's choice), so install the pinned version globally (`npm install -g pnpm@<version>`), and `pnpm -v` there shows it.

- **How it's set up** (Node manager, its paths, where pnpm is installed, the pnpm store) is per machine: local.md → Machine. If local.md doesn't say, ask the user rather than guess.
- **The desktop app sees a private copy of `AppData`:** the Claude desktop app is a packaged Windows app, so Windows gives it its own copy of the user's `AppData` folders, on every drive. Keep Node versions and global tools out of `AppData` (or agent shells won't find them), and:
  - a Node manager whose own executable is under `AppData` (nvm-windows by default) isn't available in agent shells. That's expected; nothing needs it.
  - anything changed or deleted under an `AppData` path touches only the app's copy, not the user's real files.
- **Changing Node version:** the user switches Node in their own terminal (section 3; with nvm-windows, `nvm install <version>; nvm use <version>`, and `nvm use` may show a Windows admin prompt). Then run `npm install -g pnpm@<version>` from an agent shell or a **new** terminal tab: the tab that ran `nvm use` has the old Node path cached and says `npm` isn't recognised. Bump `.nvmrc`, `engines` and the versions in SKILL.md and this file together.
- **Changing pnpm version:** install the new version globally first (`npm install -g pnpm@<version>`), then `pnpm self-update <version>` in the repo writes all three of its pins at once: `packageManager`, `devEngines.packageManager.version` and the lockfile's first document. Bumping one alone stops every pnpm command (`onFail: "error"`). `self-update` also installs that pnpm under `PNPM_HOME` (`AppData\Local\pnpm`: `bin` and the version folder under `global`, such as `global\v11` (its name may not follow pnpm's own version: list `global` to find it); from the desktop app, its private copy), later on PATH than the global one, where it would silently stand in for a missing global pnpm after a later Node switch: delete those two folders afterwards (never `store` or `package-manager-store`, the package store installs use).
- Ignore pnpm's "Update available" notice (the version is pinned) and npm's warning that pnpm's install scripts aren't allowlisted.

## 2. Dependencies

- `pnpm install` (or `pnpm add <pkg>` / `pnpm add -D <pkg>`). It first verifies the lockfile against supply-chain policies and can sit at "Progress: resolved 0" for a few minutes: normal; wait before deciding it has hung.
- **`ERR_PNPM_PACKAGE_MANAGER_REMOVE_MODULES_DIR` / "Access is denied"**: pnpm wanted to rebuild `node_modules` while something held a file open, and may have deleted **part** of it. Re-run the same command. If it keeps failing, ask the user to close anything using the project (editor language servers, a running Vitest UI or watch build) rather than killing processes yourself.
- **`ERR_PNPM_UNSUPPORTED_ENGINE`** after a dependency update: `engineStrict` makes dependencies' own `engines` ranges strict too, not only ours, so the new version may want another Node.
- Check: `node_modules/.pnpm` exists and `pnpm list <pkg>` shows the version.
- **Re-resolving the lockfile from scratch** (say, a removed package still resolved as some dependency's optional peer): save a copy of `pnpm-lock.yaml`, delete it **and** `node_modules/.pnpm/lock.yaml` (with only the first gone, pnpm rewrites the lockfile from what's installed), and run `pnpm install`. The lockfile is two YAML documents: the first (`packageManagerDependencies`) pins pnpm itself, and a fresh resolve writes only the second, so put the first back from the copy, unchanged, above the new one's `---`. Then `pnpm install --frozen-lockfile` must pass (as CI runs it); list which packages changed version: dependencies move within their ranges.
- **The editor's TypeScript link:** `postinstall` (`build/link-editor-tsdk.ts`) links `node_modules/.tsrs-tsdk` to the folder holding tsrs's language server for this platform (Windows: tsrs's native package; elsewhere `tsrs/tsdk`), which `.vscode/settings.json` points VS Code's TypeScript 7 extension (`TypeScriptTeam.native-preview`) at. pnpm runs `postinstall` on a fresh install only, not when `node_modules` is up to date or on `pnpm add`, and the link survives those. On Windows the link names the native package's versioned folder, so after a tsrs update it still points at the old version (until pnpm prunes that folder): run `node build/link-editor-tsdk.ts` after a tsrs update and whenever the link is missing (VS Code can't find the TypeScript 7 SDK). It only warns on a problem, so an install never fails over it.
- **Checking VS Code runs tsrs:** after a window reload, a `tsgo` process whose parent is `Code.exe` (`Get-CimInstance Win32_Process -Filter "Name='tsgo.exe'"`, and its `ParentProcessId`) is tsrs: the TypeScript 7 extension's own bundled TypeScript is `tsc.exe`. Windows hides the process's path from an unelevated shell, so tell by the name.

## 3. Fallback: the user's terminal

Normal work doesn't need it. Use the user's own terminal (`run_in_terminal`) only for what must change their real environment: nvm, Node versions, global installs, anything under `AppData` (section 1). Toolchain changes need their go-ahead first.

- It takes only literal command lines (no variables, pipes or parentheses). Put anything more complex in a `.ps1` in the scratchpad and run it with `& '<path>'`.
- Send output to a scratchpad log (`<command> *> <scratchpad>\x.log; echo DONE`) and read the log; the screen shows only the last lines.
- At most 6 agent-opened tabs at a time: close finished ones with `stop_terminal_tab` (`close: true`).

Once `node -v` and `pnpm -v` look right and `node_modules` is installed, everything else is in [SKILL.md](SKILL.md).
