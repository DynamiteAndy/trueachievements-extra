# Open items

Everything carried over from finished sessions still to check or do, in one place so nothing is lost (the maintainer's rule). None is a known bug: most are checks an agent can't do yet, needing staff access some accounts lack, a site event, a release, or clicks that save (the user's to make). Add new ones here, saying what each needs; who is getting it for this account goes in local.md (git-ignored: the repo is public). Take an item out once done, moving what was found into the right skill file.

**Two lists, split by whether the work is still going on** (the maintainer's ruling):
- **`refactoring.md`** at the repo root (git-ignored): work in progress, within a session and across the sessions running now (bigger refactors and the like). A review tracks its own work in `dist/refactoring-lanes/<review>/` (repo-review, step 1). Create `refactoring.md` when there's something to note; delete it once its items are done. When an item lands, move it to a "Done" section as one line and put what was learned into this skill. Fold later updates into an open item's text. Never delete an item while the list is in use: correct a wrong claim in place, and move one judged not worth doing to its own section with the reason.
- **This file** (committed): what's carried over once a session has finished, for every later session. An item still open in `refactoring.md` when the work ends moves here.

**Before starting a session's work, glance at the headings** and mention any item the user might now be able to unblock (local.md says what this account is waiting on).

## Needs the next release

### `main`'s ruleset and the bot's dist commit

- **The check:** on the next version bump, does `main`'s ruleset ask for an extra approval because of the bot's dist commit on the pull request (`require_extra_approval_for_unattributed_changes`)? If so, the merge waits on that approval.
- **What it needs:** a release.
- Record the answer in build-and-ci.md → "`main` has a ruleset".

## Needs a package release

### Storybook's Preact renderer fixes

- **A control change remounts the story** ([storybookjs/storybook#38044](https://github.com/storybookjs/storybook/pull/38044), the maintainer's PR): the story's state and what its `play` did are lost, and a story of a feature on the site's markup crashes ("Cycle detected") on its second change, so CollapsibleGroupsHeader keeps separate Expanded and Collapsed stories with the control hidden. **Once released:** bump `@storybook/preact` (through `storybook-preact-rsbuild`), merge those stories into one with an `expanded` control (check CollapseButton's and HideableRow's split stories the same way), and drop storybook.md's warning that a control change undoes `play`.
- **No teardown from `renderToCanvas`:** Preact's renderer returns nothing for Storybook to unmount a story with (React's and Vue's do). Storybook's UI clears the canvas on each switch, so it only matters for running stories as tests (below). Not in #38044 yet.

### Running every story as a test (shelved)

- **Shelved** (the maintainer's choice). It was built and worked: `pnpm test:storybook` ran all 180 stories and their `play` steps in headless Chromium, once per theme (360 runs, about a minute), through Storybook's Vitest addon (`@storybook/addon-vitest` with `@vitest/browser-playwright`). Taken out because the addon needs Storybook's Vite builder and our framework is Rsbuild's.
- **Why not `@storybook/test-runner`:** it supports Storybook up to 10.6 only, with no open issue or PR for 11.
- **What the Vitest route needed:** a Vite plugin supplying the virtual project-annotations module (`preview.tsx` and the addons' previews, from Storybook's presets), and an unmount after each story, for the missing teardown above (without it 5 stories failed). Vite, not Rsbuild, compiled its stories, so a story could pass one and break in the other.
- **Revisit when:** storybook-rsbuild offers a story-testing route (an Rsbuild plugin over Storybook's portable stories, run in Rstest's browser mode; none exists, and no issue asks for one), or the maintainer wants the Vitest route back. Worth raising with storybook-rsbuild's maintainers once #664 is merged.

## Needs a Mac

### The tab bars and a right-click on macOS

- **The change:** a tab bar's drag-scroll starts on the left button only (`ui/tabs/TabBar/use-tab-bar-scroll.ts`, `useDragScroll`'s `press`). On macOS the context menu opens on the right button's press and takes its release, which left the bar scrolling as the pointer moved.
- **The check:** on a Mac, with a fresh `pnpm run build:dev`, right-click a tab in an overflowing tab bar (the settings menu's, the emoji picker's or Extra Guides'), close the context menu, and move the pointer over the bar: it shouldn't scroll.
- **What it needs:** someone with a Mac and the dev script.

## Needs the release script installed

### What `httpIntercept` sees in release builds

- **The worry:** Vista patches `unsafeWindow`'s `fetch` and `XMLHttpRequest` only when the manager provides `unsafeWindow`, which only the dev build grants (`build/metadata.ts`). Without it Vista may patch the userscript's own globals instead, so in release the page's own traffic might never reach `httpIntercept`: the sticky header's gamer-header wait and the walkthrough autosave toast would never fire for release users. The script's own requests would then pass through it, so a release caller of `applyRequestListeners` would run its request listeners twice.
- **The check:** install a release-variant build (`pnpm run build:prod`, then `dist/local/trueachievements-extras.user.js`) in Tampermonkey in place of the dev one, open a walkthrough edit page, and see whether the autosave toast shows; in the page's console, `XMLHttpRequest.name` reads `CustomXHR` when Vista patched the page's. Put the dev script back afterwards.
- **What it needs:** the user's OK to swap the installed script, and a walkthrough edit page the account can open.

## Needs the user's click

### Improved image selector names after an upload

- **The worry:** the selector reads the image list's anchors once (`edit-walkthrough-page/ImprovedImageSelector/ImprovedImageSelector.tsx`, the `useMemo` over `.ivimage a`, keyed only on the image viewer), so if the site adds an uploaded image to the list in place, it shows no name until a reload.
- **The check:** on a walkthrough edit page with a fresh `pnpm run build:dev`, the user uploads an image through Add images (a child window, `multiimagehandler.aspx`). Then open the image selector: does the new image have its name under it? If not, is `.imageviewer` the same node as before the upload (the site appended to it) or a new one (our controller should have re-mounted)?
- **The fix if it fails:** keep the anchors in state, filled from `mutationObserver.onElementAdded('.ivimage a', …, { root: imageViewer })`.
- **What it needs:** the user's upload (it saves to their walkthrough), on an edit page their account can open.

## Needs staff access to a particular walkthrough

Which walkthroughs this developer's account manages, their statuses: local.md (the access history: local-history.md). How to reach each page: [staff-pages.md](staff-pages.md).

### A walkthrough whose achievements are on two games' pages

- **The worry:**
  - The preview's Walkthrough Achievements reads only the first game's achievements page (`walkthrough-preview/aside-content.ts`: `getAchievementsInWalkthrough`, from the `walkthroughMarkup.previewGameLinks` read), so a second game's achievements would be missing.
  - Both match the manage page's achievements table by name alone, one row per name, the first row winning (the preview's `rowsByName` in `getAchievementsInWalkthrough`, the table links' `cellsByName`). Once the preview reads a second game, two same-named achievements (one per game) would both take that first row and its page; revisit the match then (the maintainer's ask): the table's rows may say which game each is from. One game can name two achievements alike too (Area 86's two "Inside the Converter"): while the table lists neither, each is added as its own row; once the server's table lists them (assigned to pages), both still take the first row, in the table links and the preview alike. Checking that needs a walkthrough of Area 86, or of another game naming two achievements alike, with the two assigned to different pages.
- **Waiting on this check:** one shared reader of every game's achievements for the preview and the manage page (each reads them now).
- **What it needs:** team access to a walkthrough covering two games whose achievements differ (e.g. a game and a separately listed DLC, or a different game), ideally with one name in both. Neither a walkthrough listing several games whose achievements are all the first game's, nor a game stack, can show it.
- **Game stacks don't show it** (checked live on Viva Piñata, 616): a stack's versions carry the main version's achievements under their own ids with the same names (Viva Piñata (GFWL) has the Xbox 360 game's 50 names), and the manage page's table lists each name once (the server's 50). The preview's Walkthrough Achievements listed all 50, and the table links linked all 50 to the main version with a `(GFWL)` link after each (before the version links change, to the main version only): right for a stack.

### Manage walkthrough's merge of an achievement listed on two pages

- **The change:** the merge of duplicate achievement rows reads and writes `textContent` (`manage-walkthrough`, timed as `Manage walkthrough: merge duplicates`). Only its spec fixture covers the merge itself: no walkthrough this account can manage (local.md) lists an achievement on two pages.
- **The check:** on a walkthrough with an achievement on two pages, the merged row shows both pages and the totals match the server's. The merge waits for the list's total, so on a long list a duplicate near the end is merged too.
- **What it needs:** team access to a walkthrough whose manage page lists an achievement twice in the server's own table (read it with a `fetch` of the page, before our merge). Halo: The Master Chief Collection (1418) doesn't: its 700 achievements are each listed once.

### The walkthrough preview's achievements by page on an in-progress walkthrough

- **The change:** the preview reads each achievement's page cell once (`walkthrough-preview/aside-content.ts`, timed as `Walkthrough preview: achievements by page`).
- **The check:** on an **In progress** walkthrough's preview, each achievement still shows under its page, as before the change.
- **What it needs:** an In progress walkthrough the account can preview with achievements assigned to its pages (the manage page's Achievements panel shows a Page for them). One with none assigned shows an empty Walkthrough Achievements: right, but it proves nothing.

## Ideas, not started (the maintainer's, after Extra Reviews)

### TrueTrophies and TrueSteamAchievements

- **Solutions:** an achievement page's "Related Achievements and Trophies" side section (`aside section.purple > article > table`) links the same achievement on TrueTrophies (`/t<id>/…`, per PlayStation version) and TrueSteamAchievements (`/a<id>/…`), with what looks like a solution count (`td.ri`). Their solutions could fill TrueTrophies and TrueSteamAchievements tabs in Extra Guides, matched by those links rather than by title, imported only where there are some.
- **Reviews:** the sister sites' Reviews tabs use TrueAchievements' own markup (`div.game-review-holder > ul.posts > li.review`, `.icon-rating`), so their reviews could be more Extra Reviews tabs, shown close to as they are.
- **Access:** a TrueAchievements page can't `fetch` them (no CORS headers): a background tab, as for the guide sites, or `GM_xmlhttpRequest` with `@connect` for the two hosts (to try live, Cloudflare included).
- **Games:** the Reviews tab doesn't link the sister sites' game pages; their slugs often match TrueAchievements' (`DREDGE`, `Dead-Island-2`), and an achievement's related links lead to them.
- **Checked live (GTA V, "A Friendship Resurrected"):**
  - The Related section comes with the late side column (`?sbonly=1`), not the server HTML. Each row is `td > a.smallicon` plus `td.ri`, whose `N <i class="fa fa-book" title="guides">` is the solution count (empty when none). It matched the solutions on the sister page (TrueTrophies PS4: 1, one `ul.posts > li.solution`).
  - Rows cover TrueAchievements' own other versions too (Xbox 360, Xbox One, Windows), TrueTrophies per PlayStation version (`https://www.truetrophies.com/t<id>/…-trophy`) and TrueSteamAchievements (`https://truesteamachievements.com/a<id>/…`, no `www`).
  - Both sister sites' achievement pages use TrueAchievements' solution markup (`li.solution > div.gamer` + `article > div.info` + `div.body`), and TrueSteamAchievements' Reviews tab its review markup (as under Reviews above).
  - TrueTrophies' PS3, PS4 and PS5 versions are separate games, each with its own solutions and reviews. Their slugs differ from TrueAchievements' (`Grand-Theft-Auto-5-PS4` against `Grand-Theft-Auto-V`), and a wrong slug sends the Reviews tab to the home page.
  - Neither sister site showed a Cloudflare check on a plain load.
- **Leaning so far (not settled, the maintainer is rethinking it):** background tabs, solutions found from the Related links (only rows with a count), one tab per site. The maintainer doesn't want TrueAchievements' other versions (an Xbox 360 and an Xbox One list can differ), and the same worry applies to the sister versions: newest only or all, labelled, is still open, as is how a game's sister Reviews page is found.

## To do (the maintainer's)

### Guide counts story: the Thor half

The `CountsOnTheAchievementsList` story in `ImportGuides.stories.tsx` covers raised counts and "Add a guide" turned into a count (G-Force). The drawn count on an unplayed game (Savior of Asgard) needs a Thor story: `test/html/game-achievements/thor-not-played.html` is condensed (Savior of Asgard, Legend of Valhalla, The Mighty Thor) but unused until the XboxAchievements Thor guide page (https://www.xboxachievements.com/game/thor-the-video-game/guide/) is captured as `xbox-achievements-guide/thor.html` (keep `div.col-md-8`, those three items), in capture mode (the page is in the script's `@match`): the panel's button, or the console command once the maintainer allows the download. Then add the story, check it in Storybook, run lint and specs.

### Gamertag Nation's several guides to one achievement, paged

- **Seen:** Gears of War's Inconceivable! (`a14426`) has two Gamertag Nation guides linking the same achievement. Extra Guides counts both but shows only the first (`guide-matching.ts`: guides linking one achievement stay with it, first shown).
- **To do:** page them in the Gamertag Nation tab as Extra Reviews pages its reviews, so each guide can be read. The count stays as it is.

### Copied guides' unreadable text colours

On TUNIC's [Bring it to the wrong fight](https://www.trueachievements.com/a355793/bring-it-to-the-wrong-fight-achievement), the second PSNProfiles guide (Tio__Zer0, guide 2 of 2) shows black text on black. Copied guides keep a `color` style (`keptStyles` in `src/features/game/shared/guide-sites/copied-html.ts`). Come back to that achievement, capture the guide as a fixture, and make Extra Guides strip text colours that would be unreadable on the site's theme; then check it live.

## Seen, not fixed (each needs the maintainer's call)

### A script's write to FEATURE-DOCUMENTATION.md refused

- **Seen:** twice, node's `writeFileSync` to FEATURE-DOCUMENTATION.md failed with `UNKNOWN` (errno -4094). Seconds later the file opened exclusively and for writing, wasn't read-only, and no window held it; the Edit tool then wrote it.
- **What it needs:** next time, note what else was running (the dev build, an editor, a sync or antivirus scan) before retrying; the cause is unknown. A new one follows shell.md's steps and goes in local-history.md's log.

### The sticky header and what's stuck under it

Found by the sticky regression sessions; all predate the review:
- **A short window:** the stuck page history runs past the window's bottom, so Back to management and Edit page can't be reached until the page's end. Two fixes offered (shrink its version list to fit, or don't stick it when taller than the window); the maintainer set it aside for now.
