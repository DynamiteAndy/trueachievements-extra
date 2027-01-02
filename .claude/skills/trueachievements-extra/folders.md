# Where code goes (the folder rule)

Read this before adding, moving or sharing code. SKILL.md holds the short form.

## Folders follow the site's addresses (the maintainer's ruling)

`src/features/<area>/<page>/<feature>/`: each area is named after the part of the site it runs on, each page as the site names it (a game's hub tabs: `game/achievements`, `game/clips`, `game/forum`; `/a<id>` is `game/achievement`).

| Area | Runs on |
|---|---|
| `all-pages` | everywhere |
| `games-list` | `/games.aspx` |
| `game` | `/game/<name>/…` |
| `gamer` | `/gamer/<name>/…` |
| `forum` | `/forum/…`: `view-board`, `my-threads`, `view-thread` |
| `news` | `/news/…` |
| `products` | `/products/…`: the Current Xbox Sales, Latest Products and Hot Content lists |
| `staff/walkthrough` | `/staff/walkthrough/…`, each page named after its `.aspx`: `manage-walkthrough`, `walkthrough-page`, `edit-walkthrough-page`, and `walkthrough-preview` for both previews (`walkthroughpreview.aspx`, `walkthroughpagepreview.aspx`) |

- A settings tab shows one or more areas (`settings-tabs.tsx`: Games is `games-list` then `game`), so a folder never moves when a setting moves tab.
- The settings tree (`storage/settings-tree.ts`) has the same shape, and each setting's storage key is its path there (`game.dlc.collapsibleGroups`): a feature that moves folder moves its settings' keys too, with a migration.
- **No `<page>` level** where the area is one page or runs everywhere (`all-pages/sticky-header`, `games-list`; `products`, whose lists share their features; `news` has one page, `news/sales`, the sale articles), or for a feature of several of its area's pages with its own settings group (`game/extra-guides`: the achievements, DLC and achievement pages). A small feature may be a file in its page's folder (`game/achievements/collapsible-groups.ts`).
- **A feature lives with its main page, where its setting is,** even when its work reaches other pages: the game forum's default thread links rewrite forum links on every page from `game/forum`; Show Walkthrough Information remembers a walkthrough's thread on a game's walkthrough page from `forum/view-thread`.
- **The settings menu is `all-pages/settings-menu`** (it runs on every page), but `src/index.ts` starts it through `settings-tabs.tsx` (`settingsMenu`), which hands it every area's panel, not through `all-pages/index.ts`.

## A feature's everything sits in its folder

`src/features/<area>/<page>/<feature>/` holds its code, components, `styles.ts`, `*.scss`, types and specs (and the `stored()` values and IndexedDB stores only it uses). Deleting the folder removes the feature, apart from:
- its lines in its page's `index.ts` and `*Settings.tsx` panel (its area's, where there's no page level), in `scss/index.scss`, and in `maintenance.ts`' `expiringStores` (for an IndexedDB store);
- its settings in `storage/settings-tree.ts` and `settings-keys.spec.ts` (with a migration dropping the stored keys), and its `stored-values.spec.ts` declarations;
- the specs that list it (`features/pages.spec.ts` its page and tasks, `features/settings-tabs.spec.tsx` its settings), and its fixtures in `test/html`.

Two features of an area sharing code use the area's `shared/` folder (`game/shared`: default status, individual progress, collapsible groups, the leaderboard link, and `guide-sites/`, which Extra Guides and Extra Reviews share).

## No duplicate code, even for two users

One copy: in the area's `shared/` folder when both features are in one area, otherwise in the shared folder its subject belongs to (below), or exported from the owning feature's `index.ts` (the sticky header reads the settings menu's `waitForSiteGamerPanel`).
- What's shared is code that is genuinely the same (a hook, a lookup, a list); a feature's own state and flow stay in its file, not behind a generic layer over two features' logic.
- When two features only look alike, keep them apart and say why; if unsure which side a case is on, ask.

**The settings menu imports no feature,** as features it doesn't own import it (the sticky header, the giveaway). Each area's `index.ts` exports its `<Area>Settings` panel (`GameSettings`, `GamesListSettings`), and `src/features/settings-tabs.tsx` lists the tabs (id, label, panel), composing a tab's panel when it shows several areas. For the reload notice, `settings-tabs.tsx` lists `settingsAppliedOnReload` (the settings that need a reload) and the `game` area hands over `settingsAppliedOnArrival` (the default filters). A new area adds its panel there; anything else the menu needs from a feature is passed in the same way.

## The shared folders, by subject (each one alias)

| Folder | Alias | Holds |
|---|---|---|
| `lib/` | `@ta-x-lib` | Pure, knows nothing of the site or the page: strings and `classNames`, promises (`allConcurrently`, `yieldToPage`), durations (`durationMs`, `fromNow`), `callAll` (run every undo in a list), `timed` (a dev-build performance measure around some work; live-site.md, "Timing a change live"), the logger |
| `site/` | `@ta-x-site` | Facts about TrueAchievements and how to read it: URL checks (`urls.ts`), the postback parser, site images, cookies. It reads the page's address and cookies, so it isn't pure |
| `storage/` | `@ta-x-storage` | What we keep: `setting()`, the settings tree (`settings-tree.ts`), effective settings, `stored()`, the migrations, IndexedDB |
| `fetch/` | `@ta-x-fetch` | Getting pages (`fetchOk`, `fetchSignedOut`, `memoizeFetch`, the fetch store), parsing one (`parsePage`, so Chrome can free it after) and watching and changing the site's own requests (HTTP intercept: `onResponse`, `onRequest`, `modify()`) |
| `page/` | `@ta-x-page` | The live page: the waits (`whenParsed`, `bodyReady`, `waitForElement`), `isFreshArrival` (a fresh visit, not a post back or reload), the observers, `mount`, page scripts, `triggerEvent`, `siteHandled` (whether the site's own handlers ran without an error), and `sticky/` (the sticky helper, `stickUnderHeader`, the slide classes and `stickyAnimations` in `slide-classes.ts`, their stylesheet `_slide-animations.scss`, and the `slide-under-sticky-header` mixin in `_sticky-under-header.scss`). It may render Preact (`mount`) but never imports `ui` |
| `ui/` | `@ta-x-ui` | Components more than one feature uses, the icons, the root and hide classes, and the stylesheet's start-up (`stylesheet.ts`: adds our sheet and the root class); each component's stylesheet is a partial beside it (`_toast.scss`) |
| `scss/` | | Base, variables, and `index.scss`, which lists every stylesheet (components', then features') in cascade order |

**Code only one feature uses** lives in that feature, and moves to a shared folder when a second feature needs it. A single-feature rule, variable or helper in `site/`, `page/` or `scss/` belongs in its feature. **These stay shared with one user** (the maintainer's rulings):
- pure helpers in `lib/`;
- the icons in `ui/icons`: every Font Awesome wrapper lives there, even one only one feature uses, as a line in `icons.tsx` rather than a folder each. Every icon, the guide sites' logos included, takes `IconProps` and passes them on. Hand-drawn icons, the guide sites' logos, and icons copied from a project we don't install (TinyMCE 6's select-all icon) stay in their feature; the logos and copied icons are credited in CREDITS.md. Never copy an icon's definition into the code to drop a package (the maintainer keeps control of their versions);
- `ListSetting` and `ListSettingItem` in `ui/settings`;
- every URL check, in `site/urls.ts`;
- `site/sentences.ts`;
- `controllerButtonStaticFolder` in `site/images.ts`;
- `buyLinkUrl` in `site/store-id.ts` and `wonAchievementsShown` in `site/achievement-status.ts`: each is one half of a pair (the same link written and read, the same setting's Won and All), and the other half has several users;
- `page/intersection-observer.ts` (a twin of the mutation and resize services);
- `page/sticky/` (the header's slide and the elements stuck under it are one mechanism).

Ask before moving any other single-user file out of a shared folder.

## Imports go one way

`lib` ← `site` ← `storage` ← `fetch` ← `page` ← `ui` ← `features` ← `src/index.ts`. A folder never imports one to its right, nor its own barrel (inside a folder, files import each other by relative path). Lint enforces both, one override per folder, worked out from that order in [build/import-direction.ts](../../../build/import-direction.ts).

**Beside the chain:**
- `src/maintenance.ts`: the daily clean-ups, at the `src/index.ts` end (may import any folder).
- `src/claim-page.ts`: the first copy of the script on a page marks it, and later ones (the dev script, the two release scripts) stand down; the same end.
- `src/dev/`: dev builds only: the DevTools hook, `preact/debug`, the signal log (`@preact/signals-debug`), debug logging, request and response rewriting (live-site.md, "Faking a value in our own requests and responses"), the tab's preset (`tab-preset.ts`: its settings, live-site.md; the off switch and capture mode, capture.md), capture mode's panel and console command saving a page as a fixture (`src/dev/capture/`, Preact; capture.md). It imports `lib`, `fetch` for the rewrite (the maintainer's ruling) and `claim-page` for the off switch's mark; no lint override checks that. Release code never imports it (only specs, stories and spec helpers may), which `test/repo/project-structure.spec.ts` checks.
- `src/resources/`: the favicons the header links to, and the placeholder picture Storybook serves (`placeholder/`, `storybook.md`).

**From outside a folder, import through its alias,** not past it into a file (`@ta-x-page`, not `../page/wait`); lint enforces this too. A spec spies on what callers import: through a barrel for callers outside the folder, on the file itself for callers inside it (testing.md).
- **Test exception:** test setup (`test/mocks`) and repo checks (`test/repo`) may import one feature file directly, by path: the features barrel would load every feature, and moving the file would take the feature's own state out of it (`test/mocks/page.ts` shuts the panels of `all-pages/shared/header-panel`; `custom-properties.spec.ts` reads a staff feature's `styles`). `src/maintenance.spec.ts` may too, for a feature's store, to check what maintenance did to it (it reads `importedGuides`): exporting a feature's own store through the barrels for one spec would let every feature reach it.
- **Storybook exception:** stories (`*.stories.tsx`) and `.storybook/helpers` may import a feature's file by path, for the same reason (the settings tab helper reads the menu's `styles` and `settings-tabs`; a ui story shows a component with the feature that uses it), and `src/ui` stories may import features at all (an `oxlint.config.mts` override for them only). The other way is closed: nothing but a stories file may import `@ta-x-storybook`, which lint enforces, so no helper reaches the userscript.

## `test/`, by job

- `support/`: the helpers specs use (`@ta-x-test` is `test/index.ts`, which re-exports `support/` only; `support/timers.ts` also has its own alias, `@ta-x-test-timers`, for the `pure` specs, as it imports nothing from `src`);
- `mocks/`: the setup Vitest runs for every `page` and `repo` spec;
- `plugins/`: the Vitest transforms;
- `repo/`: specs that check the repo rather than `src` (project structure, spec style, workflows, grants, state reset between tests, env stubs, the markdown loader), and repo checks that read several folders' code (`custom-properties.spec.ts`: the custom property names across `page`, a staff feature and the SCSS);
- `tools/`: `pnpm test:mutate`; `compare-live/compare.ts`, which flags fixtures the live site has moved on from (capture.md → "Is a fixture out of date?"); `browser/`, which runs a built script in a real browser with no network: `built-script.ts` (`pnpm test:built`) and `replay.ts` ([replay.md](replay.md));
- `html/`: the fixtures.
