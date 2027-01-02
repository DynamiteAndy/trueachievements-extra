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
  - Both match the manage page's achievements table by name (`rowFinder`, used by the preview's `getAchievementsInWalkthrough` and the table links' `linkAchievements`), one row per name, the first row winning, except a name two achievements of one game share (Area 86's two "Inside the Converter"), whose rows take their ids from their pages' previews (`shared/row-achievements.ts`). Once the preview reads a second game, two same-named achievements (one per game) would both take that first row and its page: `sharedNames` counts a name per game, as a game stack's versions share every name. Revisit the match then (the maintainer's ask): the ids from the pages' previews could cover that case too.
- **Waiting on this check:** one shared reader of every game's achievements for the preview and the manage page (each reads them now).
- **What it needs:** team access to a walkthrough covering two games whose achievements differ (e.g. a game and a separately listed DLC, or a different game), ideally with one name in both. Neither a walkthrough listing several games whose achievements are all the first game's, nor a game stack, can show it.
- **Game stacks don't show it** (checked live on Viva Piñata, 616): a stack's versions carry the main version's achievements under their own ids with the same names (Viva Piñata (GFWL) has the Xbox 360 game's 50 names), and the manage page's table lists each name once (the server's 50). The preview's Walkthrough Achievements listed all 50, and the table links linked all 50 to the main version with a `(GFWL)` link after each (before the version links change, to the main version only): right for a stack.

### Back to management on a slow connection, for an editor

- **The check:** with Add Walkthrough Team Button on and the connection throttled, does the walkthrough page show exactly one "Back to management"? An owner's page does, but that's the site's own button; ours is only added where the site gives none.
- **What it needs:** team access to a walkthrough whose page doesn't have the site's button.

### Row controls on Ready for review and Ready for publish walkthroughs

- **The worry:** with a page open, the manage page's Pages rows get their order dropdown and delete cross back on In progress walkthroughs only (`manage-walkthrough/page-row-controls.tsx`, the `walkthroughMarkup.status` check). A Published walkthrough's rows have neither even with no page open; what Ready for review and Ready for publish show, and whether a page can be opened on them at all, hasn't been seen.
- **Waiting on this check:** whether the status check should take those two statuses too (the maintainer's call: In progress only for now).
- **What it needs:** team access to a walkthrough in Ready for review or Ready for publish. Capture its manage page with no page open and, if the site allows, with a page open (script off), then compare the rows with an In progress one's.

## Needs the live site (the maintainer's Chrome, Tampermonkey and sign-in)

### Is it a real problem?

- **Large counts on Gamertag Nation:** does it write a rating count over 999 with a comma, or shortened ("2.1K", as it does its player counts, which our reader would take as 21)? The most seen: 229 (Halo 3). XboxAchievements writes neither ("1199 ratings"), and PlaystationTrophies is the same site reskinned.

- **A long wishlist:** Latest and Hot's wishlist labels read `/gamer/<name>/wishlist` once and take it as the whole list. One of 11 items has no page links. Is a much longer one split into pages? If so, items past the first get no label. Its search box asks the site (`?q=`), so it doesn't settle it. **What it needs:** a gamer with a long wishlist.

### Do the latest fixes work there?

- **Raise a Bug:** GitHub only uses a form once it's on `main`. Does the settings menu's button then open it with the version, browser, theme and settings filled in?
- **Autosave when signed out:** with the editor left open and the user signed out in another tab, the site answers each autosave exactly as it does signed in (200, `{"d":""}`), so the toast goes by the missing `GamerID` cookie and says to sign in again. Whether the site keeps the text can't be checked from the site: even a signed-in autosave isn't loaded back into the editor or listed in Page History (site-quirks.md), so only the site's developers could say. The retry must not run for it: the site takes the answer as a save and books its own next one. Signing out removes the `GamerID` cookie, and it expires with the site's other sign-in cookies. Untested, as it can't be made to happen: the site ending the session on its own side while the cookies stay (the toast would then still say "Autosave successful.").
- **A sale's last day:** what does the sales list say in place of "10 days"? The basket reads days, hours and minutes (`shopping-cart/product-fields.ts`, `endsIn`). **What it needs:** a sale about to end.
- **An ended sale in the basket:** does its refresh icon show, and bring in the price it's back to? **What it needs:** an item in the basket whose sale has ended.
- **Saving a page for a replay:** does replay.md's snippet save a live page that replays with nothing `UNANSWERED`? It has only been run offline, inside a saved page. **What it needs:** one page load, signed in.
- **The tab bars:** with a real touchpad, do the emoji panel's tabs slide and stop as they should? A mouse and a sideways wheel do.

## Seen, not fixed (each needs the maintainer's call)

### A script's write to FEATURE-DOCUMENTATION.md refused

- **Seen:** twice, node's `writeFileSync` to FEATURE-DOCUMENTATION.md failed with `UNKNOWN` (errno -4094). Seconds later the file opened exclusively and for writing, wasn't read-only, and no window held it; the Edit tool then wrote it.
- **What it needs:** next time, note what else was running (the dev build, an editor, a sync or antivirus scan) before retrying; the cause is unknown. A new one follows shell.md's steps and goes in local-history.md's log.

### Two `forgetLastGamer` specs fail

- **Seen:** "should still empty the cache, without failing" (both cases, `src/maintenance.spec.ts`) spies on `localStorage`'s `getItem` and `setItem`, and the leak guard (`test/mocks/leaks.ts`) fails a test that leaves a spy there. The code they check isn't at fault. The maintainer left them out of the work that found them.
- **What it needs:** the maintainer's go-ahead, then replacing the storage itself with `stubPageGlobal`, which puts it back after the test.

### The freeze on very long sale articles

- **Seen:** on an article with about 2,300 prices and three sale settings on, loading has three long freezes, timed live with a minified build:
  - **The site's own scripts as the page is parsed,** the longest on most loads: there with the script off too.
  - **The basket adding every button,** about 250 ms.
  - **One just after the page has loaded, with no script running, ours or anyone's.** Performance recordings (one each way) show the browser painting the whole article, not only what's on screen: 134 ms with every setting off, 440 ms with the sale settings on. What asks for that paint isn't named in them. The sale settings make it longer because the tables skipped while off screen are all laid out then: the work is moved there, not added (about 2,150 ms of browser work in the first 2.6 s with the settings off, 2,225 ms with them on).
- **What it needs:** nothing known that we can do about the first or the last. Skipping stays, as loading is worse without it, and buttons only near the screen were tried for the second (decisions.md, "Features").

### The sticky header and what's stuck under it

Found by the sticky regression sessions; all predate the review:

- **A short window:** the stuck page history runs past the window's bottom, so Back to management and Edit page can't be reached until the page's end. Two fixes offered (shrink its version list to fit, or don't stick it when taller than the window); the maintainer set it aside for now.
