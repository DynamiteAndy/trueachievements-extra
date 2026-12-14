# Review decisions

What reviews have settled: what the maintainer declined or kept, and what verification rejected (marked *(verification)*). A matching finding is dropped unless its code has changed in a way that undoes the reason.

- **Lanes read "Every lane" plus the sections in their lanes.md "Decisions" column; verifiers read it all.**
- One line per entry: subject, decision, why; the story goes in the project skill's history.md. **No dates** (the project skill's rule). Add entries at close (SKILL.md, step 7) in the section of the area they're about, or in "Every lane" when a lane outside that area could raise them; remove one when its code is gone.

## Every lane

- **The emoji list and compress-json:** stay. Never raise them.
- **Font Awesome icons:** stay in their npm packages, `free-regular-svg-icons` included for one icon. Never inline a Font Awesome icon's definition. The maintainer keeps control of the versions.
- **Shared files with one user:** stay shared: folders.md's "These stay shared with one user" list (the folder rule's listed exceptions).
- **The tab bars' per-position selected-tab colours:** intended, not a leftover.
- **The sticky header starting hidden on a page loaded part-way down:** intended.
- **A setting with nothing to do on the page yet:** stays registered and checks again when applied (Individual Progress, Collapsible Groups on a game without DLC).
- **"Never TypeScript `any`":** means `any` written in our code. Implicit `any` from a library's types isn't covered.
- **A comment line past 120 columns, alone:** below the bar while lint passes; rewrap it when the file is touched anyway. *(verification)*
- **Stories set the saved page a feature starts on as HTML** (`siteMarkup` with `dangerouslySetInnerHTML`), as specs do with `document.body.innerHTML`: the maintainer's ruling, as it's our own file from `test/html` (storybook.md).
- **`src/ui` stories importing features:** allowed by an `.oxlintrc.json` override, to show a shared component where a feature uses it (the maintainer).
- **A starting-open prop on Accordion (or CollapseButton, HideableRow) for stories:** not wanted. Stories open groups with `expandedArg`; `defaultExpanded` was added and removed as nothing but a story used it.
- **A feature section's direct parts build their own story surroundings:** ReviewPost's (a copied review) and ReviewVerdict's stories don't spread the section's meta; only a part inside a part, or a part that exists only in one state of its section (OfficialReview), spreads the other's meta. Don't raise ReviewPost or ReviewVerdict for not spreading ExtraReviews. (the maintainer's call)
- **gamer.spec reads the real signed-in header fixture** (`home-page/header-signed-in.html`) for `readGamer` on the site's real header: the real-fixture rule reaches dev tools' specs too, as real markup holds the gamertag as the site writes it (the maintainer's ruling, "use the fixtures"). Its hand-written page stays beside it, for the cookie and every place a page shows the gamer (`readGamer`'s id test, `removeGamer`, `checkNoGamer`), which no one fixture holds.

## Shared code: lib, site, storage, fetch, page, ui, scss

- **`saveSetting` and `ImprovedImageSelector`'s `setId`:** stay. Lint's `react(immutability)` refuses assigning `.value` on a prop, so they can't be inlined.
- **The news highlight margins in `base.scss`:** stay. They keep a highlighted news item in line with the other rows.
- **The six "site buttons":** stay separate. They mirror different site markup.
- **Staff-only CSS in the shared stylesheet** (28% of it, 1.6 kB gzipped): stays. Rules are scoped, so splitting it saves under 1 ms of parse time, not worth a second stylesheet path.
- **The intersection service's observer per root, margin and threshold:** stays general, although its one caller passes none. It's a twin of the mutation and resize services (the folder rule's exception).
- **The `slide-under-sticky-header` mixin with one user:** stays as a mixin.
- **Toast's `warning` type:** stays, although no feature shows one. It's one of the site's four toast styles (the maintainer declined removing it).
- **httpIntercept's listener list is copied on add, and a once listener's run is waited for:** a listener added mid-traffic doesn't run on traffic already going through, and a `once` listener that is async or calls `modify()` runs once for concurrent traffic (the maintainer asked for both after the dev request rewrite started adding listeners per request). The old "no caller adds a listener mid-response" rejection went with it.
- **`YouTubeVideo`'s inline `padding-bottom`** equal to its stylesheet's: it mirrors the site's lazyYT markup, which sets it inline. *(verification)*
- **`MemoizeFetch` as a class:** it has two instances (the preview's public pages pass their own fetch). *(verification)*
- **Observer services re-reporting an element to earlier matchers; the resize observer never disconnecting:** the callbacks are idempotent, and an idle observer costs nothing. *(verification)*
- **`logger.info` with no production caller:** one level of the logger's own set. *(verification)*
- **`maintenance.ts` building the page's `outerHTML` on every visit, before `refreshMemoizedFetch` finds whether it's cached:** measured at about 3 ms on a very long page. *(verification)*
- **A redirected fetch cached under the address asked for:** the pages we cache are fetched from pages already signed in, and a public page's redirect is right to cache. *(verification)*
- **The "…WithId" URL checks accepting an empty id:** nothing goes wrong; it would only tighten them. *(verification)*
- **`callAll` stopping at the first undo that throws:** none of the undos can realistically throw (`moveInto` guards a moved reference, the effects catch their own errors). *(verification)*
- **`waitForSideColumnSlot` waiting out its 10 s on a page with no side column:** no feature calls it there. *(verification)*
- **Releasing a drag over a tab selects it:** it doesn't; the click goes to the tab bar. *(verification)*
- **Capture's site CSS keeping every `@font-face` and `@keyframes`, whatever the fixture uses:** stays, comment included; trimming unused animations is more code for fixture bytes nobody has asked about (the maintainer kept it).
- **Capture's server-read sheets treating alternate, print or `<noscript>` sheets as screen CSS, and dropping `@import` without a word:** stays; none of the test/html fixtures has one. Raise it again only if a page's `<head>` or sheets gain one (the maintainer kept it).
- **Capture's "attributes kept as written" with `href` keeping every link's full query string:** stays; it's opt-in, the developer picks it, and the fixture header records it (the maintainer kept it).
- **The capture panel's focus going to `<body>` on Close, no Escape, and its status region appearing with its first message:** stay; dev-only panel, and every result also goes to the console and `data-ta-x-capture` (the maintainer kept them).

## Features

- **A toggle with sub-settings:** the toggle is `noBorderWhenChecked`, the rows it reveals `underToggle` (Remain Stuck and the "Override … Settings" toggles included: "it's a grouping").
- **The Games tab's Forums group keeps its name** beside the Forums tab: the maintainer chose to have the shared override hint name "the Forums tab" rather than rename the group.
- **The official review's Comments label hidden with Extra Reviews off** (`extra-reviews.scss`): always on, as it fixes the site's own button (its label spills out of the round icon on a Reviews tab). The maintainer's call.
- **A review score name's keyboard focus ring in dark theme** (Extra Reviews score bar): no fix needed. The browser's own ring shows clearly when tabbing onto a name such as "Audio". The maintainer's call.
- **Extra Guides and Extra Reviews on one template** (`shared/guide-sites`): every enabled site's posts show on the page (the tabs only switch the side column); a site's links changing keeps its page number, clamped; a site turned off cancels its waiting imports, while one already running finishes and keeps "Importing…" on its row; a copied post's author link opens in a new tab. The maintainer's calls.
- **`useSiteLinks` needs the same `sites` list on every render** (`site-links.ts`): its cleanup cancels waiting imports whenever `sites` changes, so a new array each render would cancel them on every redraw. Both features pass a module constant (`guideSites`, `reviewSites`), so it can't happen; no code change. The maintainer's call.
- **Related guides beside imported guides** (`extra-guides/related-guides.ts`, `related-tabs.tsx`): they share the imported-guides store, hand-over and daily sweep, but TrueAchievements' own versions are fetched directly (no background tab), related posts sort by score (oldest first on a tie) and say which version they came from, and they show only on achievement pages. The maintainer's call: those differences are wanted.
- **The Related section's headings** (`related-guides.ts`): only "Related Achievements and Trophies", "Related Achievements" and "Related Trophies" are read, not any "Related …" heading, so a section like "Related Games" is never taken for versions. The maintainer's call.
- **The guide-site tab bar with every site on** (`SiteSection`): seven tabs overflow the side column and the last ones need the bar scrolled; kept as is. The maintainer's call.
- **Guide pagination's end arrows** (`SitePagination`): at the first and last page they keep their colour, pointer and hover and do nothing, as the forum's pagination does (only `aria-disabled` says so). The maintainer's call: match the forum.
- **The TrueSteamAchievements tab's `www.` site link** (`RelatedPanel`): no fix needed; `www.truesteamachievements.com` redirects to the bare domain.
- **Guide-site logos' backgrounds:** each logo carries its own disc, as the site's emblems do (`/images-svg/ta-emblem.svg`, `tt-emblem.svg`, `tsa-emblem.svg`), so TrueAchievements' sits on a black disc and none needs a theme-specific colour. Outside the disc they stay transparent. The maintainer's call: follow the site's design.
- **A forum link naming a tab keeps it:** Default Thread Type applies only when the address has no `type`.
- **`staff/walkthrough/shared/walkthrough-markup.ts`:** stays one file. It's the manage page's markup in one place, which both staff features read. The page-preview path lives here too, as both features read page previews.
- **The settings menu footer's line under Raise a Bug / Request a Feature:** stays black in dark theme (our `border-color: #000`).
- **The settings menu's lines:** the gamer menu's rule, drawn by the stylesheet from a row's place and checked by `settings-menu-lines.spec.tsx` (components.md). Helper text stays 12px in its own colour; the tabs and the footer stay as they are.
- **The ➤ marker on the settings menu's markdown lists:** stays centred on its item, also on long ones (the maintainer, over moving it to the first line).
- **The Credits heading's yellow lines** (none on Changelog's): stay. They part Credits from the changelog above it; on Changelog they'd sit right under the tab bar.
- **The keyword lists' row** (Keywords): its label's 5px gap above the field and its 13px items (the site's own panel `li` rule) stay; the items are values, not helper text.
- **jscolor:** stays, with the site's 39 colours as swatches, and it also drives Text color / Background color. It was compared against Coloris, Pickr, vanilla-colorful, iro.js and a picker of our own; size (about 13 kB gzipped) and its GPL licence were known.
- **`AskForm`'s own click handler:** stays. `linkAction(send)` trips lint's `react(refs)`, because its callbacks read a ref (components.md).
- **Remove Multiple Games' Started check:** stays beside the 0-achievements check, although the maintainer says a started game always has an achievement won (not seen otherwise live). It matches the site's own rule and costs no requests.
- **The YouTube player's `title="YouTube video player"`:** stays ours. The site's lazyYT iframe has none (site-looks.md).
- **The settings menu's 350px minimum height:** stays, although a window under about 382px then runs its footer's version line past the bottom. It follows TA's own gamer menu (the maintainer).
- **The walkthrough editor's Controller Buttons and Insert Xbox captures fallbacks:** stay, although the site's toolbar has both today: there was a time when it didn't.
- **The giveaway forgetting what it tried when the same gamer signs out and back in:** fine. At most one extra post, and usually none, as the fresh page already shows the giveaway entered.
- **The settings menu footer's Raise a Bug / Request a Feature buttons:** navy `#0a558c` in both themes, the site's `.base-button.navy` (the homepage's "More news"), chosen by the maintainer after the site's dark grey vanished into the footer and its light blue gave white text 3.05:1; white on navy is 7.8:1. Their white `:focus-visible` ring needs `!important`, as the site sets `a { outline: 0 !important }`.
- **A staff review's sub-score text sits behind its bar's name, a button that opens it** (`ScoreBars`), rather than shown under every bar: the maintainer's pick, keeping the side panel short; the text reaches the keyboard and screen readers, and there's no `title` tooltip.
- **Gamertag Nation reviews' titles aren't read or shown:** the maintainer's call (many are "(untitled review)").
- **Gamertag Nation guides show a 0 comments button,** though the site has no comments on guides: as the site's own solutions show one, the maintainer's call.
- **Copied pictures smaller than their float box are stretched to fill it,** softer than their own size: the maintainer's call, as the old reviews' pictures are small and the sites have no larger copies.
- **Floated pictures are moved down to the middle of the paragraph beside them by measuring** (`CopiedBody/centre-floats.ts`, again on resize): the maintainer's pick; CSS can't centre a float against its text.
- **Centring floated pictures measures again until they stop moving** (`centre-floats.ts`, up to `maxPasses`), not in one batched pass: measured on Gears of War 2's reviews at about 0.7 ms a frame more than one pass while the column narrows, below the bar; the maintainer took the width line (`CopiedBody`'s `ta-x-copied-body-width`) that stopped its ResizeObserver loop error instead.
- **Community ratings are whole stars out of ten:** the review pages show nothing finer (the `data-rating` beside them is the reader's own rating).
- **Copied reviews' dates come from a fixed month list** (`Sep`), not `Intl`'s en-GB (`Sept`): TrueAchievements' server writes its reviews' dates with `Sep`.
- **A Gamertag Nation date whose order the page can't settle is shown as the site wrote it** (a signed-in reader's page with every day and month at 12 or under): the page has no machine-readable date, and guessing could swap day and month.
- **The copied review's date is hidden below 768px wide, its "imported from" line kept:** as the site hides a post's dates there, and as an imported guide keeps its line.
- **The guide sites' import closes its tab at the two-minute give-up:** stays, even if the user is still answering a bot check there (the maintainer's ruling, raised as an accessibility time limit; leaving the tab open or a "Keep waiting" control were declined).
- **Version labels colliding on one platform** in manage walkthrough's table links (e.g. `Completionist (XBO), (XBO)`): declined by the maintainer, not a real scenario.
- **Manage walkthrough's Achievements heading's fixed 15px last cell** (`manage-walkthrough.scss`): closed, not happening. The site always shows the rows' 15px scrollbar on Windows, so heading and columns line up (checked on 616 and on 3567 cut to 3 rows). Only Mac overlay scrollbars are untested.
- **The table links' other-version labels kept on one line (`nowrap`):** closed, not happening. The Achievements panel is a fixed 350px; at 200% zoom none of 616's names overflows.
- **A shared reader for every game's achievements (preview and manage page):** waits on the open-items.md check for walkthroughs covering two games. *(verification)*
- **The preview's lookup not cancelled on unmount:** nothing outside specs unmounts the aside. *(verification)*
- **The walkthrough statuses written in two places:** the settings list is the site's filter, the preview's the subset it covers. They only look alike. *(verification)*
- **The one-task `allConcurrently` in manage walkthrough:** it catches a throw, so the entry still hands back its unmount. *(verification)*
- **Remove Multiple Games checking `#txtSelectedGameIDs` holds numbers:** only the site's script fills it, from `chkMultiEdit_<id>` (read live: bare comma-joined ids), and a bad value stops the run before any request (the maintainer agreed). *(verification)*
- **Focus after Remove Multiple Games' list reload:** checked live with the keyboard; focus stays on the button and the menu and status stay shown (the maintainer agreed). *(verification)*
- **Default Status's all-won check reading the list as shown:** a fresh GET always shows All (site-quirks.md). *(verification)*
- **Old Gamertag Nation `games.php` guide links:** no released version could store one. *(verification)*
- **jscolor's auto-install reading `data-jscolor` attributes:** nothing puts such markup on the staff edit page, and patching it would break our pickers. *(verification)*
- **The wrench's dark focus ring in the dark theme:** the site's own header links have the same ring. *(verification)*
- **Imported guides matched to the achievement by exact title:** no case-folding or other loose match until a game whose guide-site names differ is found (PSNProfiles' Tunic names match TrueAchievements' exactly; the sites have used exact titles without a recorded miss). *(verification)*
- **`table:has(img)` in copied text:** a copied table with any picture takes the post's width; not narrowed to screenshots until a guide with a table of small pictures (buttons) shows it stretched. *(verification)*
- **The achievement title waiting for the page to be parsed** (`getAchievementTitle`, `whenParsed`) before the Extra Guides section loads: kept; the cost is tens of milliseconds, and the title isn't there to read sooner. *(verification)*
- **The import queue's `.catch` on each turn** (`link-imports.ts`, `inTurn`): kept though no turn rejects today; without it one rejected turn would stop that site's imports until a reload. *(verification)*
- **A plain web address in an image's name** (`image-handler.ts`, `asCaption`): kept, so Insert with caption works like the site's own; the site turns a picture address there into an image on save. Image tags are still removed and `&`, `<`, `>` escaped (the maintainer's call: "work same way as site but be secure").
- **Focus after Insert with caption in the image selector:** no fix needed. TinyMCE's insert moves focus into the editor before the selector hides, so a key typed next lands right after the inserted caption (checked live with Space on the button). The maintainer agreed. *(verification)*
- **The image selector while a delete runs** (`ImageActions`, `ImprovedImageSelector`): Delete image, Insert with caption and the image itself are greyed out (`aria-disabled`, 40%) and ignore clicks until the site answers, and a second Delete on the same image is ignored. The maintainer's call ("do both, grey it out").
- **Focus after a successful Delete in the image selector:** moves to the next image's Delete image, else the previous one, else Add images; left alone if the focus moved elsewhere during the delete. The maintainer's pick, for deleting several in a row.
- **The image selector reads the upload window on its first opening** (`readDeletableImages`), not on every edit page load, since the read fetches and parses the game's whole upload window; Delete buttons so appear a moment after the first opening. The maintainer's call.
- **Retrying a thumbnail that failed to load** (`retry-thumbnails.ts`): the same address, up to 5 times 2 seconds apart, with no cache-busting and not the site's Reload image (a server action). The maintainer's call; the site writes an upload's thumbnail a moment after the upload.

## Build, CI and packages

- **`rspack-merge`:** stays for the dev and prod configs, although plain spreads give deep-equal configs.
- **CI:** extra runs (scheduled or repeat) and coverage thresholds are allowed (standard runners are free on this public repo) as long as runs are cleaned up: cancelled when superseded; a pull request's runs before its previous commit deleted by its next run (`prune-old-runs`), and the dist commit's held runs by the job that pushed it; deleted by `cleanup.yml` when held for approval or over two weeks old; no release build on a draft; and no lint, test or build on the release's dist commit. Keep runs quick.
- **htmlnano:** stays, although it saves under 100 bytes gzipped; only its `minifyJs` is off (no terser warning).
- **`@preact/signals-devtools-ui` (an in-page signals panel in dev builds):** not wanted. `@preact/signals-debug` console logging is in instead.
- **A `.meta.js` header file for `@updateURL`:** not wanted (the maintainer: leave it).
- **Byte-exact per-source sizes** (a source-map script or `sonda`): not wanted. Rsdoctor (`pnpm run analyse`, `analyse:diff`) is enough.
- **knip:** not added. Its one run found two stale exports, both removed.
- **Codecov bundle analysis:** not added. Codecov Test Analytics is in (`ci.yml`).
- **A pnpm other than the pinned one:** stops with an error (`devEngines.packageManager.onFail: "error"`), rather than switching itself.
- **Indirect packages:** the update step and its verification check direct packages and the Node and pnpm pins only; pnpm looks after the rest of the lockfile. The build lane has no lockfile check; the security lane's supply-chain check of it stays.
- **The comment-stripping plugin in `rspack.prod.conf.ts`:** stays. rspack's `extractSourceMap` leaves the two Preact Signals `sourceMappingURL` comments, which sit mid-line.
- **`eslint-plugin-storybook` through oxlint's `jsPlugins`:** stays, although jsPlugins is alpha and the plugin brings ESLint 10 and TypeScript 6 in as unhoisted peers. Nothing runs ESLint, and the type check keeps the workspace's TypeScript.
- **The explicit lint rule lines that match oxlint's defaults** (`react/jsx-key`, `react/exhaustive-deps`, the `jsx-a11y/*: "error"` lines): stay. They keep the rules on if a later oxlint moves them out of its defaults. The three vitest lines are needed anyway: the plugin is on only in the specs override, where the defaults don't apply.
- **No `test` script in package.json:** the skill, CI and VS Code all use explicit commands. *(verification)*
- **The dev-watch task's ts-loader problem matcher:** its background patterns match rspack's output, which Debug Chrome's wait needs. *(verification)*
- **VS Code's template comments in `.vscode` files:** the comments rule covers `src` and specs. *(verification)*
- **`build/link-editor-tsdk.ts` linking macOS and Linux to a missing folder:** tsrs ships `tsdk/`. *(verification)*

## Tests and stories

- **The Reviews tab count's shared first read** (`review-site-links.ts`' `loadReviewLinks`) is module state reset per test in `test/mocks/page.ts`: the maintainer chose sharing the read over two reads.
- **"Renders the text as text" guards** (ImageTitle, ManageWalkthroughAchievementRow, WalkthroughPageRow specs): stay. They guard text other people write against a switch to `dangerouslySetInnerHTML`.
- **A component's spec checks its own branches,** even one the feature spec above also renders (WalkthroughEditors' bare picture and `rel`): don't delete it as redundant.
- **Each control's Space row in its Enter/Space table:** stays, as its "works like a button" contract, although `clickOnEnterOrSpace` has its own spec.
- **Extra Reviews' section (`ExtraReviews`) has no spec file of its own:** `import-reviews.spec.tsx`, the feature's, is its spec, as the section is the whole feature; its parts (`ReviewVerdict`, `ScoreBars`, and its copied post's `review-posts.tsx`) have theirs.
- **`class-names.spec.ts` reading every file's `ta-x-` names, not only `styles.ts`:** the names outside a `styles.ts` are mostly element ids, the scan would need an allowance for the accordion's id prefix, and none clash (the maintainer agreed). *(verification)*
- **RemoveGames' hidden-column spec deleting the column's cells:** the site leaves an unticked column out of both the headers and the rows (checked live), which is what the spec does (the maintainer agreed). *(verification)*
- **RemoveGames.spec's placement line reading back where the spec put the button:** `add-remove-games.spec.tsx` checks the real placement (the maintainer agreed). *(verification)*
- **Specs that looked redundant but each catch a break of their own:** urls.spec's hole test (a short array), `controllerButtonStaticFolder`'s only check, a feature's own selector check, ImportGuides.spec's "should add nothing for a guide page that is already linked, reading nothing again", the giveaway's "if not enabled" row (the live-settings rule), and a test over real data that is the only behaviour check of its path. *(verification)*
- **Small spec merges below the bar:** the picker-theme table, trimming assertions that repeat a lower component's spec, a merge that reads worse than the tests, and the read-guide-page, add-achievement-leaderboard-link, guide-site-links, floating-menus and workflows tables; `sticky.spec.ts`'s 200px/100px pair, as each catches a break the other doesn't. *(verification)*
- **A real sleep in place of `tick()` to catch a look-up delayed by a timer:** the specs wait with `tick()`, so only a deliberate 5 ms+ timer in an effect would slip by. *(verification)*
- **The specs' compiled CSS not byte-identical to the build's:** only the spacing inside `calc()` differs. *(verification)*
- **A spec for the posts list never loading:** the section asks for the link either way. *(verification)*
- **`createPageScript` written out where `addPageScript` would do:** scripts added to `<head>` would leak between specs (`isolate: false`), and preventing that costs more lines than it saves. *(verification)*
- **The two reduced-motion stylesheet specs overlapping** (`src/ui/stylesheet.spec.ts`): one covers the slides' and accordions' transitions, the other the loaders' spin, and they share only the parsing of the reduced-motion rules; both came from rspack's PSNProfiles review, not Storybook's. *(verification)*
- **`siteViolations` with no user of its own:** handled; import-reviews.spec.tsx's Comments-label spec uses it. *(verification)*
- **A spec for the walkthrough preview keeping its page previews across a post back:** a break costs one extra request nobody sees, and the page shows the same (the maintainer agreed). *(verification)*

## Skills and docs

- **`refactoring.md` beside `open-items.md`:** not a contradiction. One is for work in progress, the other for what carries over.
- **The Feature Documentation:** mirrors the settings menu, an accordion per tab (SKILL.md); its wording was trimmed with the maintainer's OK, so don't re-expand it.
- **The CHANGELOG's 4.0.0 renames line opening with "Renamed":** no rule sets the changelog's verbs ("Optimised" and "Initial" open lines too), and the maintainer approved the line (the maintainer agreed). *(verification)*
- **Splitting live checks into their own skill; regrouping history.md; reshaping page-map.md's tables; shortening the skill description; CLAUDE.md repeating SKILL.md's first step:** each costs more than it saves for the agents reading them. *(verification)*
- **What every session reads is kept short:** SKILL.md's folder rule lives in folders.md (SKILL.md keeps a short form), local.md's dated notes and refused-writes log in local-history.md, open-items.md is read by its headings, and decisions.md is grouped by lane area. The maintainer's call, for token cost; it overrules an earlier verification rejection of moving the folder rule out.
- **The Models table has no risk tiers and no mixed models or effort:** routing by risk within code (Sonnet for stylesheets, xhigh for storage or grants), trading model for effort, switching mid-session, splitting by step, a cheaper or different verifier, and splitting the small change review were each weighed and turned down; no xhigh (the maintainer's call). Change a row only after a measured side-by-side run on past reviews with known findings (first candidate: Opus at medium against Sonnet at high for build, skills and ponytail).
- **The Node and pnpm versions in several places:** SKILL.md's start-of-session check needs them inline, and setup.md lists every place to bump. *(verification)*
- **Walkthrough ids in history.md's stories:** they're about the site, and the ids are already in tracked specs and fixtures. *(verification)*
- **A rule found only in history.md, and the "six site buttons" entry naming none:** below the bar; components.md already says to check the real markup first. *(verification)*
- **CHANGELOG's 4.0.0 renamed-settings line** doesn't name PSNProfiles in the guides heading: right, as PSNProfiles' setting is new, not renamed, and has its own "Added support" line. *(verification)*
- **The project skill's description not naming Storybook:** the skill is always loaded, and SKILL.md already links storybook.md. *(verification)*
- **history.md's sections not kept in date order:** they never have been; each section groups one subject's stories. *(verification)*
- **Older history.md lines a later change makes partly out of date:** left as written at their date; the newer line and open-items.md say what's still open (the maintainer agreed). *(verification)*
- **Long history.md lines:** no rule caps a line's length; trimming one gains little (the maintainer agreed). *(verification)*
