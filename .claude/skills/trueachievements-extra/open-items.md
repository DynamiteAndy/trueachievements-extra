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

### Retiring `dist/`

- **Why:** installs from before 4.0.0 update from `dist/` on `main`, and 4.0.0 from GitHub Releases. So `dist/` needs one last release, 4.0.0, to move them over, and nothing after it.
- **Inside the 4.0.0 pull request, once the bot has committed 4.0.0's scripts to `dist/`** (it does when the pull request stops being a draft), and not before, or those installs never move: take out `release-dist.yml`, `ci.yml`'s release parts (its `workflow_dispatch` trigger, the `dist-only` job, and what waits for it in `lint`, `test`, `build` and `ci`), their checks in `workflows.spec.ts` and the README's Build Release Dist steps, and make lint's dist check refuse any change to `dist/*.js`.
- **Six months after v4.0.0 is out:** delete the two scripts from `dist/`, the pre-commit hook's dist part, and `auto-release.yml`'s dist check.
- **What it needs:** the 4.0.0 release. Then put build-and-ci.md → "Releasing" in the past tense.

## Needs a package release

### Storybook's Preact renderer fixes

- **A control change remounts the story** ([storybookjs/storybook#38044](https://github.com/storybookjs/storybook/pull/38044), the maintainer's PR): the story's state and what its `play` did are lost, and a story of a feature on the site's markup can crash ("Cycle detected") on its second change, so SaleArticle's starts and stops its features just after the render. **Once released:** bump `@storybook/preact` (through `storybook-preact-rsbuild`), start and stop that story's feature in its effect again, and drop storybook.md's warning that a control change undoes `play`, with its rule on controls for stories of features on the site's markup (stop on unmount and a fresh page copy, or start and stop after the render).
- **No teardown from `renderToCanvas`:** Preact's renderer returns nothing for Storybook to unmount a story with (React's and Vue's do). Storybook's UI clears the canvas on each switch, so it only matters for a check that draws several stories in one page (`pnpm test:stories` loads a fresh page for each). Not in #38044 yet.

## Needs a Mac

### The tab bars and a right-click on macOS

- **The change:** a tab bar's drag-scroll starts on the left button only (`ui/tabs/TabBar/use-tab-bar-scroll.ts`, `useDragScroll`'s `press`). On macOS the context menu opens on the right button's press and takes its release, which left the bar scrolling as the pointer moved.
- **The check:** on a Mac, with a fresh `pnpm run build:dev`, right-click a tab in an overflowing tab bar (the settings menu's, the emoji picker's or Extra Guides'), close the context menu, and move the pointer over the bar: it shouldn't scroll.
- **What it needs:** someone with a Mac and the dev script.

## Needs staff access to a particular walkthrough

Which walkthroughs this developer's account manages, their statuses: local.md (the access history: local-history.md). How to reach each page: [staff-pages.md](staff-pages.md).

### A walkthrough whose achievements are on two games' pages

- **The worry:**
  - The preview's Walkthrough Achievements reads only the first game's achievements page (`walkthrough-preview/aside-content.ts`: `getAchievementsInWalkthrough`, from the `walkthroughMarkup.previewGameLinks` read), so a second game's achievements would be missing.
  - Both match the manage page's achievements table by name (the preview's `rowsByName` in `getAchievementsInWalkthrough`, the table links' `cellsByName`), one row per name, the first row winning, except a name two achievements of one game share (Area 86's two "Inside the Converter"), whose rows take their ids from their pages' previews (`shared/achievement-ids.ts`). Once the preview reads a second game, two same-named achievements (one per game) would both take that first row and its page: `sharedNames` counts a name per game, as a game stack's versions share every name. Revisit the match then (the maintainer's ask): the ids from the pages' previews could cover that case too.
- **Waiting on this check:** one shared reader of every game's achievements for the preview and the manage page (each reads them now).
- **What it needs:** team access to a walkthrough covering two games whose achievements differ (e.g. a game and a separately listed DLC, or a different game), ideally with one name in both. Neither a walkthrough listing several games whose achievements are all the first game's, nor a game stack, can show it.
- **Game stacks don't show it** (checked live on Viva Piñata, 616): a stack's versions carry the main version's achievements under their own ids with the same names (Viva Piñata (GFWL) has the Xbox 360 game's 50 names), and the manage page's table lists each name once (the server's 50). The preview's Walkthrough Achievements listed all 50, and the table links linked all 50 to the main version with a `(GFWL)` link after each (before the version links change, to the main version only): right for a stack.

### Row controls on Ready for review and Ready for publish walkthroughs

- **The worry:** with a page open, the manage page's Pages rows get their order dropdown and delete cross back on In progress walkthroughs only (`manage-walkthrough/page-row-controls.tsx`, the `walkthroughMarkup.status` check). A Published walkthrough's rows have neither even with no page open; what Ready for review and Ready for publish show, and whether a page can be opened on them at all, hasn't been seen.
- **Waiting on this check:** whether the status check should take those two statuses too (the maintainer's call: In progress only for now).
- **What it needs:** team access to a walkthrough in Ready for review or Ready for publish. Capture its manage page with no page open and, if the site allows, with a page open (script off), then compare the rows with an In progress one's.

## Needs the live site (the maintainer's Chrome, Tampermonkey and sign-in)

### Is it a real problem?

- **Two buttons that work once per page:** on a gamer's achievements list (Group achievements by game) and on a games list (Highlight games not in collection), press the button, then change page. If the list changes without the whole page loading, pressing it again does nothing, and both need fixing: `GroupByGameButton.tsx` and `HighlightGamesNotInCollectionButton.tsx` only ever set their state to true. If the whole page loads, there's no bug.
- **Old settings after the Back button:** change a setting on a second page, then press Back. If the first page's menu shows the old value, a list saved there would undo the change: `reloadSettings()` on `pageshow` when `persisted` is set.
- **Large counts on the guide sites:** do they write them with a comma ("rated by 1,204 people")? Our reader takes both ways; none of the captured pages has one that large.
- **A walkthrough with no achievements yet:** does its manage page show "Total records: 0"? If not, Add Missing Buttons never lists its missing ones.

### Do the latest fixes work there?

- **Raise a Bug:** GitHub only uses a form once it's on `main`. Does the settings menu's button then open it with the version, browser, theme and settings filled in?
- **The sticky header on a touch screen:** does it still move properly on a long flick?
- **The tab bars:** with a mouse and with a touchpad, do the emoji panel's tabs drag, slide and stop as they should, stopping while the pointer is held still?
- **The emoji panel:** one Tab reaches an emoji and one more leaves; the arrow keys move between them. Do the skin tone boxes change the picker while it's open?
- **Remove Multiple Games:** does the list still reload after a removal, and do the keyboard's focus rings show on our links drawn as buttons ("Choose again" and "Link this guide" weren't seen in Storybook)?
- **The staff editor:** does Toggle Theme work with Enter and Space, do the colour pickers sit right in Table, Cell and Row properties (and does Ok on an untouched cell leave its colours unset), and does "Autosave failed." show at the next autosave with the connection off?
- **The staff pages on a slow connection:** does the manage page still get its side column, and the walkthrough page one Back to management?
- **Giveaways while Cloudflare blocks them:** one tab or warning in a quarter of an hour, not one a page.
- **Firefox:** dismiss the blocked-page toast with its button, then trigger another: does it leave by itself?
- **The rest that shows:** each at least once in both themes.
- **On Windows:** does `pnpm test:stories` drive the installed Chrome, does the lint step run when Claude finishes a reply, and does Windows' emoji font draw every emoji left in the panel?

## Waiting on the maintainer

### htmlnano

- The only package `pnpm audit` complains about, through an old `posthtml`; no danger here, as it only reads this repo's markdown. Taking it out would add about 130 bytes gzipped. Put off for later.

### The built script on a saved page

- A second check beside `pnpm test:stories`, agreed but not in yet: it runs the finished, minified script on a page from `test/html` with no network, which neither the specs nor Storybook do. It has to load the built file, and that carries the author's email address in its header, which a privacy check in Claude's cloud session refuses. It can be built in a session on the maintainer's own computer, or with that check's go-ahead.

## Seen, not fixed (each needs the maintainer's call)

### "This one" sounds the same on every row

- When an imported page has several guides, each row's button is just "This one" to a screen reader (`GuideChoices`). Naming the guide in a label would tell them apart.

### Table properties sets white by itself (the staff editor)

- Our colour picker fills an empty Border color and Background color with white as the dialog opens, and Ok then sets both, even when nothing was changed. Cell and Row properties leave them empty. Passing `required: false` for all three in `append-color-picker.ts` would end it.

### A script's write to FEATURE-DOCUMENTATION.md refused

- **Seen:** twice, node's `writeFileSync` to FEATURE-DOCUMENTATION.md failed with `UNKNOWN` (errno -4094). Seconds later the file opened exclusively and for writing, wasn't read-only, and no window held it; the Edit tool then wrote it.
- **What it needs:** next time, note what else was running (the dev build, an editor, a sync or antivirus scan) before retrying; the cause is unknown. A new one follows shell.md's steps and goes in local-history.md's log.

### The sticky header and what's stuck under it

Found by the sticky regression sessions; all predate the review:

- **A short window:** the stuck page history runs past the window's bottom, so Back to management and Edit page can't be reached until the page's end. Two fixes offered (shrink its version list to fit, or don't stick it when taller than the window); the maintainer set it aside for now.
