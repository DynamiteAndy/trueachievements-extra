---
name: trueachievements-extra
description: TrueAchievements Extra (Preact/TypeScript Tampermonkey userscript) - how to work on this repo. Use at the start of every session here; when running node, pnpm, vitest, oxlint or rspack; adding or renaming a setting, stored value or feature (migrations, FEATURE-DOCUMENTATION, CHANGELOG); writing components or specs; a failing install or spec ("Worker exited unexpectedly", "GM_getValue is not defined", "[object Object]" rendered); CI or release changes; finding the page or folder for a feature; the developer's account and machine notes (local.md); and any live check on trueachievements.com or a guide site (pages, fixtures, theme, Preact DevTools states, staff walkthrough pages).
---

# TrueAchievements Extra: working on this repo as an agent

**At the start of a session:**
1. **Read [local.md](local.md) if it exists** (git-ignored): this developer's account (staff access, walkthroughs, edit page ids, threads), site preferences (theme, settings to put back, games played) and machine (repo path, Node, Chrome and Tampermonkey, file-handle tools). **If it doesn't exist,** offer to create it now ([creating-local.md](creating-local.md)); if the user would rather not, ask only for what the task needs. Never guess another developer's account facts.
2. Check `node -v` (expect `v26.13.1`) and `pnpm -v` (expect `12.31.0`). If either is wrong or missing, `node_modules` isn't installed, or an install fails, read [setup.md](setup.md).
3. List [open-items.md](open-items.md)'s headings (`grep -E '^#{2,3} ' .claude/skills/trueachievements-extra/open-items.md`), mention any item the user might now unblock (local.md, "Who each open item waits on"), and read a section only when the task touches it.

"The user" is whoever you're working with; "the maintainer" is the repo's owner, whose rulings bind everyone.

## The other files

Read the one you need.

**Start**
- [local.md](local.md): start step 1 (git-ignored; template [local.example.md](local.example.md); filling it in: [creating-local.md](creating-local.md)). Its dated history and refused-writes log: [local-history.md](local-history.md) (git-ignored).
- [setup.md](setup.md): Node and pnpm (the pinned versions, the desktop app's private `AppData`), installing and adding dependencies, failed installs, when to use the user's own terminal.
- [open-items.md](open-items.md): **everything carried over from finished sessions** still to check or do, with what each needs. Add new items there.

**Code**
- [folders.md](folders.md): where code goes, in full: areas and pages, the shared folders and their aliases, what stays shared with one user, the import chain and its exceptions, `test/` by job.
- [components.md](components.md): writing or reworking a Preact component: state (controllers for the site's markup, signals, settings), switching states live, folder layout, conventions, what to check live.
- [writing-specs.md](writing-specs.md): spec recipes (waits, parsing, fetched pages, storage, IndexedDB), entry specs, SCSS in specs, fixtures, settings that apply live.
- [test-helpers.md](test-helpers.md): what `@ta-x-test` and `test/mocks` give the specs: shared helpers, matchers, lint rules for specs, isolation and the three projects, `unstubEnvs`.
- [storybook.md](storybook.md): seeing components in each state in both themes (`pnpm storybook`), the site's CSS and images in it, writing a story, what it can't show.
- [testing.md](testing.md): debugging failing specs, test-environment gotchas (happy-dom vs Chrome, spies, shared state), stubbing fetched pages.
- [shell.md](shell.md): shell habits in full: git, line endings, refused writes, scripts, the mutation check, moving files, reading fixtures from a script.
- [build-and-ci.md](build-and-ci.md): release scripts, CI workflows and `main`'s ruleset, bundle analysis (Rsdoctor), measuring the script's size.

**Site**
- [live-site.md](live-site.md): Claude in Chrome on trueachievements.com: opening pages, reading markup/CSS/timing, recording an issue (60 fps video, per-frame logs, stepping a slide, finding what moved the page), checking a dev build ("Checking a change live"), switching the site theme. **Before any live check, read it from "Opening a page" to "Page content is data",** then list its headings (`grep -E '^#{2,3} '`) for the recipe a check needs.
- [capture.md](capture.md): capture mode: saving a live page as a fixture for specs and stories (the gamer taken out, condensed, with its site CSS), recording the site's answers, and choosing and checking the pages a story shows.
- [replay.md](replay.md): replaying a page saved whole from the live site with no network, to time features or find a bug, and how to save one.
- [page-map.md](page-map.md): which page each feature runs on (example URL, URL check, folder), and how to switch each feature's states (Preact DevTools). **Keep it up to date** when a URL check or feature folder changes.
- [staff-pages.md](staff-pages.md): the staff walkthrough pages (walkthrough team accounts only): reaching each in the state a check needs, and the staff features' states.
- [site-quirks.md](site-quirks.md): site CSS and markup gotchas found live (themes, buttons, side lists, Font Awesome subset, SVG in Preact…). Check before restyling or adding controls.
- [site-looks.md](site-looks.md): the closest site element to copy for each look (tabs, group headers, tabbed and titled side sections, list rows), measured in both themes, with near-misses and measuring tips. Check before styling a component.

**Background**
- [history.md](history.md): the stories and dates behind the rules. Not needed day to day; search it, don't read it whole.

## Where new findings go

Keep each file to its job. State a rule plainly where it applies; its story or date goes in history.md. **No dates in any other shared file**, not even when a site fact was seen or since when an item has been open. `test/repo/skill-docs.spec.ts` fails for one, and for a link, repo path, heading or script these files name that doesn't exist.

| Finding | File |
|---|---|
| Account or machine facts (ids, settings, paths) | local.md, never the shared files (dated notes and incidents: local-history.md) |
| A feature's page, URL check or folder | page-map.md |
| A component's states and how to switch them | page-map.md (staff features: staff-pages.md) |
| How to reach a staff page's states | staff-pages.md |
| A site gotcha | site-quirks.md, under its heading |
| Something still to check or do, carried over from a finished session | open-items.md (who is getting it for this account: local.md) |
| Work in progress, within a session or across running ones | `refactoring.md` at the repo root (git-ignored; open-items.md, top) |
| A maintainer's ruling | the file where it applies, stated as a rule; its date and reason in history.md |
| The story or date behind a rule | history.md |

Anything else goes in the file whose job it is ("The other files", above).

## Where code goes (short form)

The full rule, with every exception, is [folders.md](folders.md): read it before adding a feature, moving code or sharing code between features.

- **Features:** `src/features/<area>/<page>/<feature>/`, named after the site's addresses (the maintainer's ruling). A feature's code, components, styles, types, specs and its own stored values sit in its folder.
- **No duplicate code, even for two users:** shared code goes in the area's `shared/` folder or the shared folder its subject belongs to; code only one feature uses stays in it, apart from the listed exceptions (folders.md). Ask before moving any other single-user file out of a shared folder.
- **Imports go one way:** `lib` ← `site` ← `storage` ← `fetch` ← `page` ← `ui` ← `features` ← `src/index.ts`, through each folder's alias (`@ta-x-lib`, `@ta-x-site`, `@ta-x-storage`, `@ta-x-fetch`, `@ta-x-page`, `@ta-x-ui`), never past it into a file and never a folder's own barrel. `oxlint.config.mts` enforces it. Test setup, repo checks, `maintenance.spec.ts` and stories have listed exceptions: read folders.md before calling a by-path import a rule break.
- **Adding or renaming a setting:** its storage key is its path in `storage/settings-tree.ts`, so a renamed or moved setting needs a migration (writing-specs.md → "Stored values and migrations"); it applies live (writing-specs.md → "Settings that apply live"); its menu row: components.md → "State", and its line in the tables of `src/features/settings-tabs.spec.tsx`; then the user docs (Rules, below).
- **The settings menu imports no feature;** each area's `index.ts` exports its `<Area>Settings` panel, listed in `src/features/settings-tabs.tsx`.

## Commands

| Task          | Command |
| ------------- | ------- |
| Tests (some)  | `pnpm vitest run <files>` (Vitest uses `vitest.config.mts` by default) |
| Tests (all)   | `pnpm vitest run` (`isolate: false`, test-helpers.md) |
| Tests (group) | `pnpm vitest run --project pure` (`lib`, `site` and `test/plugins` in plain Node), `--project page` (everything with the page and Tampermonkey mocks), `--project repo` (`test/repo`: the repo checks) |
| Benchmark     | `pnpm vitest bench <filter> --reporter=default` (`*.bench.ts` only, which `vitest run` ignores: [writing-specs.md](writing-specs.md) → "Measuring before and after") |
| Full check | `pnpm check`, below |
| Lint and type check | `pnpm run lint` (the pre-commit hook and CI run it): the oxfmt check, then oxlint, which type-checks too through `tsrs` (build-and-ci.md). No separate script and no `typescript` package; type errors alone: `pnpm exec tsrs -p tsconfig.json`. `pnpm run fix` formats, then fixes what oxlint can |
| Dev build     | `pnpm run build:dev`, written to the untracked `dist/trueachievements-extras.debug.js`, `.dev.user.js` and Firefox's `.dev.firefox.user.js` (inline source maps, `eval-cheap-module-source-map`) |
| Prod build    | `pnpm run build:prod` / `pnpm run build:prod-min` (`--config-name prod` / `prod-min`), `pnpm run build:prod-all` for both in one process, or `pnpm run build` for dev plus `build:prod-all`; written to the untracked `dist/local/` |
| Mutation check | `pnpm test:mutate <experiments.json> [id]` ([shell.md](shell.md)) |
| Fixtures out of date? | `node test/tools/compare-live/compare.ts [fixture or folder]` ([capture.md](capture.md)) |
| CI specs      | `pnpm run test:github`: what CI runs (`vitest run` with lcov coverage and a JUnit report in `dist/coverage/`, both uploaded to Codecov: build-and-ci.md) |
| Capture a fixture | capture mode in a dev build (capture.md) |
| Storybook | `pnpm storybook` (serves `http://localhost:6006`, reloads on save), `pnpm storybook:build` (into `dist/storybook`) ([storybook.md](storybook.md)) |
| Story check | `pnpm test:stories [part of a story's id]`: draws every story in both themes and runs the accessibility check on our elements ([storybook.md](storybook.md)) |
| Built script check | `pnpm test:built`: builds the minified script and runs it on a few captured pages in a hidden Chrome with no network, granted only what its header asks for ([built-script.ts](../../../test/tools/browser/built-script.ts)). Run it after a change to the build, the header or a package the script ships. Add a page to its list for a feature only the build could break |
| Replay a saved page | `node test/tools/browser/replay.ts dist/replay/<page>.json`, after a dev build ([replay.md](replay.md)) |
| Watch, Vitest UI, Rsdoctor | `pnpm start` (`build:dev` with `--watch`), `pnpm test:reports`, `pnpm run analyse` (`prod-min` with `--env analyse`; [build-and-ci.md](build-and-ci.md)): only when asked, below |

- **Always use `pnpm run build:dev` for dev builds.** The dev script `@require`s that `debug.js` by a `file://` path (setup.md, section 0), so a reload runs your build, with source maps in the browser's dev tools. If the user has `pnpm start` (watch mode) running, it rebuilds on every save: don't build alongside it.
- **Never run `pnpm run build:release` locally:** it writes the tracked release scripts in `dist/`, which only CI commits (the release build, on the version bump's pull request); `git checkout -- dist` undoes it ([build-and-ci.md](build-and-ci.md)).
- **A change to the userscript header** (`build/metadata.ts`: `@match`, `@grant`, any `@connect`) **needs the user to reinstall the dev script** from `dist/trueachievements-extras.dev.user.js` (Firefox: `.dev.firefox.user.js`): Tampermonkey reads the header from the installed script. Ask them; don't change their Tampermonkey setup yourself.
- **Don't run `pnpm start`, `pnpm test:reports` (the Vitest UI) or `pnpm run analyse` unless the user asks.** The Vitest UI needs the tokened "UI started at …?token=…" address it prints (the plain one answers 403), writes its report to `dist/html`, and runs in watch mode: stop its `node` process too when done.

## The full check: `pnpm check`

Lint (with the type check), then every spec, then the dev build. It stops at the first failure and exits with an error, so a finished run means all three passed: don't pipe it through `grep` or `tail`, which hide that. Specs print only the failures and the totals.

- Colour output is off in agent shells (`FORCE_COLOR=0` / `NO_COLOR=1` in `.claude/settings.json` `env`).
- **Formatting is enforced:** a badly formatted file fails `pnpm run lint` and the pre-commit hook. `pnpm run fix` (or `pnpm exec oxfmt --write <files>`) reformats. The `test/html` fixtures are excluded (`.oxfmtrc.json` `ignorePatterns`): they keep the site's own markup.

## Shell habits

The essentials (scripts, refused writes, the mutation check and moving files: [shell.md](shell.md)):

- **Start every Bash command with `cd <repo> &&`** (the repo's Git Bash path, in local.md) or use absolute paths.
- **Chain dependent steps with `&&`**, so a failed step doesn't run the next against the wrong files.
- **Never `git stash`**, not even one path (`.claude/settings.json` refuses it, and `build:release`, though not `git -C <folder> stash`); `git mv` / `git rm` stage their changes; commit only when the user says to (asked after each change review or verification pass: shell.md).
- **Scripts with quotes, template literals, regexes, backslashes or Markdown backticks** go in a scratchpad file (`node <file>`), never `node -e` or a heredoc.
- **Back up `src` and `test` to the scratchpad** before a script edits many files: much of the work is untracked.
- **Every scripted write goes through a helper that catches a refusal:** local.md's write-or-catch helper, where it names one (it retries and reads back); a refused write: shell.md.

## Baseline: everything is clean

CI runs lint (with the type check) and the specs, then the prod build (`ci.yml`, [build-and-ci.md](build-and-ci.md)). Locally, any failure from these is a regression:

- **Tests:** all pass. Compare against the count from a run on the code before your change, not a number written here.
- **Type check:** zero errors from lint's type check (`tsrs`) over `src`, `test`, `build` and the `.mts` configs, with `"strict": true` (nulls included, in specs too: writing-specs.md, "Elements a spec needs"). One `tsconfig.json`, `noEmit`, with the spec globals (`vitest/globals`) everywhere; rspack reads it for path aliases too.
- **Lint:** `oxlint --deny-warnings`: any warning fails lint, the pre-commit hook and CI (usually an unused import left by a deleted test): fix it. `console` is allowed in specs, `build/` and `test/tools/` (`oxlint.config.mts` overrides).
- **`unsafeWindow` is banned by lint** (`no-restricted-globals` and `no-restricted-properties`), apart from `src/dev/devtools-hook.ts`, the Preact DevTools hook in dev builds (the maintainer's one exception: an extension's hook, not a site global; don't widen it). Never add another override or a disable comment for it, and never suggest `unsafeWindow` for site globals, even as an option. `test/repo/userscript-grants.spec.ts` keeps it out of the release metadata's grants. Reach site globals through markup instead (`href="javascript:Postback(...)"`; components.md).

## Rules for any agent on this repo (the maintainer's)

**Live checks**
- **Verify live, don't assume.** Don't conclude anything about the site from one quick look: check again once the page has loaded, on the page where the feature really runs, or move the tab to a page that shows it. Live checks follow [live-site.md](live-site.md).
- **A live check covers both themes:** switch the theme yourself and put the user's back (live-site.md → "Switching the site theme").
- **Check signed out in the test browser,** never by signing the user out: a second browser with our dev script, never signed in (live-site.md → "Opening a page"; local.md names it). Staff pages open only for a signed-in walkthrough team account, so they get no signed-out check: say so in the reply.
- **Check every place a change reaches,** not just the main one: list every user of what changed (grep the component or function) and open each one's page (a shared `TabBar` means the settings menu, Extra Guides **and** the emoji picker). If one can't be reached, ask the user to open it; never call a skipped one fine.
- **Don't click anything that saves the user's data** (posts, saves, staff actions); the user does those clicks. **The one exception: the user's site settings** (the theme, `/customize.aspx`) **may be switched for a check without asking, and must be put back** (reload to confirm; local.md records how the user keeps them).
- **Our own settings may be changed for a check, and must be put back:** snapshot every control in the settings menu first and compare after ([live-site.md](live-site.md) → "Changing our settings for a check"). The site's own settings follow the exception above.
- **Never crawl the site:** no script that fetches page after page in a loop, even read-only and spaced out; it loads someone else's site from the user's signed-in account and could look like abuse. To find a page for a check, search the web (`site:trueachievements.com …`) or ask the user; fetch only the few pages a check needs.
- **Open walkthrough edit pages yourself** for read-only checks (no need to ask), and say in the reply that you did. The site autosaves there on load and every 30 s; with nothing typed that saves the page unchanged, which is fine. Never type or click in the editor, and leave the page once done. local.md names edit pages this account can open.

**Code and specs**
- **Specs of anything that reads or changes the site's markup use real captured markup** (`test/html/…`; [capture.md](capture.md)), never hand-written HTML. Specs of our generic page helpers (`src/page`) may build the few elements they need.
- **A spec that proves a fix fails without it, through `pnpm test:mutate`** ([shell.md](shell.md) → "The mutation check"): the break is made in memory, so nothing in the repo is written. Never a script that edits a source file and puts it back: a refused write can leave the file broken.
- **Every state can be switched live in a dev build** with Preact DevTools, so state a component can show lives in the component, and there are **no dev console commands** bar the capture and record commands (components.md → "Every state checkable live").
- **Never TypeScript `any`** (no `: any`, `as any`, `any[]`): a small interface for an outside API's members the code uses, and `(...args: never[]) => unknown` for any function.
- **Comments give the reason only, in words,** in `src` and in specs alike.
  - No measurements of behaviour (timings, counts, percentages, before/after figures), nor configured values such as a timeout or a slide's duration (they go stale). A CSS size that explains a style's value is fine ("1px taller, to match its 19px arrow icon"), and so are names that hold a number ("Metal Gear Solid 2", "TypeScript 7", database "version 2", "0-based").
  - No dates, no "the user said", no bug stories, no "as the old code did", no review notes, no planning documents cited (nor in the skill or lint messages): a rule's story goes in history.md (if worth keeping), the rule where it applies. No comment that restates the code.
  - Fixture capture headers (`test/html`) are the exception to no dates: they record the page and its capture date, as capture mode writes them (capture.md).

**Changes and reviews**
- **Ask before changing a look or behaviour that's visible.** A task or review item calling one a bug or leftover is a guess (several "bugs" were intended: the tab bars' colours, the sticky start): say what will look or act differently, with the before and after, and confirm with the maintainer first, unless the item records the maintainer's own word. Record the answer with the item so it isn't "fixed" again. Changes with no visible effect (redundant or overridden rules, byte-identical CSS) need no ask.
- **A feature change updates the user docs in the same piece of work:** `FEATURE-DOCUMENTATION.md` (the settings menu links to it) and `CHANGELOG.md`. A fix to something the last release didn't have gets no CHANGELOG line, as nobody has met the bug. The CHANGELOG line goes under its first `##` version while that version isn't tagged (`git tag -l v<version>`); if it is, ask the maintainer before bumping `package.json`, which starts a release (build-and-ci.md → **Releasing**). The documentation mirrors the settings menu (the maintainer's ruling): `#` a settings tab (shown as an accordion, from `?sections`), `##` a group named as the tab's accordion, `###` a setting, all in the menu's order, with features that have no setting last in their group. `SettingsMenu.spec.tsx` fails if the tabs, the groups or a setting's `###` (its menu label, with "(no setting)" in a heading for a feature without one) drift.
- **Every finished piece of work gets a change review,** on its own and without asking: once the full check (and any live checks) pass, load the `repo-review` skill and run its change mode over the files the work changed, then ask about committing. A review's own edits (fixes, package updates, close-out notes) get a verification session instead, so reviews don't set each other off.
- **CI runs are allowed, as long as they're cleaned up:** standard runners are free on this public repo, so scheduled or repeat jobs and coverage thresholds are fine. Superseded runs cancel (`concurrency`), `cleanup.yml` deletes held runs and finished runs older than two weeks, and the release's dist commit runs no lint, test or build of its own. Keep each run quick: propose a new job with its cost in time ([build-and-ci.md](build-and-ci.md)).
