# Page map

Which TrueAchievements page each feature runs on: the page to open (example URL) and the feature folder that changes a given page.

- **Check** is the URL test the feature runs, from `src/site/urls.ts` (`<Group>Regex.Test.<name>()`); a feature runs only where it passes.
- **Folder** is relative to `src/features/` (unless it starts `src/`) and follows the page's address ([folders.md](folders.md) → "Folders follow the site's addresses"). Its settings sit at the same path in `storage/settings-tree.ts`, which is also their storage key (`game/achievements`: `settings.game.achievements`, `game.achievements.defaultStatus`).
- **Keep this up to date** when a feature's URL check changes or a feature folder is added or moved. A feature added inside a page folder a row already lists needs an edit only for what a check must know (its own URL condition, or the page to see it on), as the rows note `show-owner-progress` and hoverable paragraphs.

### Switching states: Preact DevTools

- **State a component owns** (its `useState`, or a signal like the settings menu's open state or `toastMessage`): change it with Preact DevTools (dev builds hand it the hook), in the extension's panel or from the page console (how agents do it, from `javascript_tool`):

  ```js
  const r = [...window.__PREACT_DEVTOOLS__.renderers.values()][0];
  const id = r.findVNodeIdForDom(element); // the component that rendered element
  r.inspect(id).hooks.filter((h) => h.editable); // its state, e.g. { name: 'useState', meta: { index: 0 }, value: true }
  r.updateHook(id, 0, false); // sets that state (hook index 0), e.g. collapses an accordion
  ```

  On an achievement group's collapse button, `false` sets its content to `max-height: 0`; `true` puts it back. A signal a component reads changes with `r.updateSignal(id, <its index in inspect(id).signals>, value)`, e.g. the toast's `{ text: 'Hello', type: 'success' }` shows a toast (DevTools then throws `i.setState is not a function` on a function component, after the change has applied: ignore it). A component with no DOM of its own (`PostList`, `OwnerProgressSection`, `PreviewAside`, and `HideableRow`, whose parts are portals) isn't what `findVNodeIdForDom` finds, and the console gets no id for it (the panel's tree shows it). `PostList` mounts the copied posts as a tree of their own, so walking up from a post stops at `SitePost`; reach `PostList` from the section instead (`SiteSection` → `SitePosts` → `PostList`). From the console, walk up from a child's vnode to it and call its state setter (dev builds only; `__` is the parent vnode, `__c.__H.__[i].__` hook `i`'s `[value, setter]`):

  ```js
  let vn = r.getVNodeById(r.findVNodeIdForDom(element)); // any element it renders
  while (vn && r.getDisplayName(vn) !== 'OwnerProgressSection') vn = vn.__;
  const [value, set] = vn.__c.__H.__[0].__;
  set({ status: 'ask' }); // later set(value) puts back what it had found
  ```

- **The Related tabs' states** are three `useState` hooks `useRelatedTabs` (`related-tabs.tsx`) adds to `ImportGuides` (find their indexes in `inspect(id).hooks`): `rows` (`null` while reading, `[]` when no version has guides), `links` (each version's import status) and `unread` (`true` shows "Couldn't read the achievement's versions").

- **What DevTools can't switch** is checked by its real trigger (a real giveaway page, a real save) and its spec; no dev commands, bar the capture command (components.md → "Every state checkable live").

### Every page

| Feature | Folder | Notes |
|---|---|---|
| Settings menu (wrench in the header) | `all-pages/settings-menu` | Signed in (the `GamerID` cookie; the page arrives with the login box either way): wrench after the gamer nav toggle, before the gamer page link; menu after the site's `.nav-gamer`. Signed out: wrench before the login box (`div.login-full`), menu at the end of `div.page`. Open it by clicking the wrench (`.js-ta-x-settings-menu-wrench`); tabs and the changelog/documentation views are its own state (Preact DevTools, below) |
| Sticky header | `all-pages/sticky-header` | Every page. The `StickyHeader` controller owns where the header is: `useState` `visibility` (`static`, `shown`, `hidden`, `hidden-instantly`), switched in Preact DevTools or by scrolling. A scroll also applies it to the header at once, as the sticky page history and editor toolbar read the header's classes in the same scroll event. **Fit Menus To Window** (its setting, applied live) measures a menu as the pointer enters its item (`fit-menus.ts`): one too tall for the window gets `ta-x-sticky-header-fit-menu` and `--ta-x-sticky-header-menu-columns` on its `li`. To see it, hover Gaming, Community or My Links in a short window (My Links: 2 columns at 550px high, 3 at 340px; after resizing, leave the item and come back, as it's measured as it opens) |
| Toast | `src/ui/toast` | Renders the site's own toast for anything that calls `showToast` (grep it to find the pages a Toast change reaches). Remove Multiple Games (game collection) is the only user of `progress` and `hideToast`, so a change there needs that page too. Any toast: set the `toastMessage` signal in Preact DevTools (above, "Switching states") |
| Hideable rows | `src/ui/hideable-row` | `hideRows()` hides a list's site rows (forum thread filters, sale hide owned / unobtainable), each through `hideRow()`, behind an eye toggle, with one "Hidden by …" line for every feature hiding it (reasons with the same `prefix` share quotes: "Hide Unobtainable Items and Owned Items"); in a table the eye shares the last cell with the site's content (`ta-x-hideable-row-toggle-cell`). Each `HideableRow` owns whether its row is hidden (`useState`, hidden at first): click its eye, or set it in Preact DevTools (find it by its toggle) |
| Accordions | `src/ui/accordion` | `Accordion` (settings menu sections) and `CollapseButton` (game achievement groups, sale tables) keep their own open state: their `useState` in Preact DevTools (above, "Switching states"), or click them |
| Emojis | `all-pages/emojis` | Reply boxes `#aeb_txtQuickReply`, `#aeb_aebMessageBody`, `#aeb_aebMessage`, `#aeb_txtAddSubComment`, `#aeb_aebComment`: a forum thread's quick reply, the full reply and new thread pages (`/forum/post.aspx?tid=<id>`, `?messageboardid=<id>`), direct messages, a news article's quick reply, an achievement's Add Guide page (`/addcomment.aspx?type=Solution&id=<id>`, which has the site's controller button) and an achievement's comment box (`/a<id>/<name>`). The picker goes in the site's smiley button's slot (the toolbar's top right on a forum quick reply), hiding the slot's own trigger and dropdown and the controller button while mounted; a box without a smiley button gets our own slot at the toolbar's end. Its People & Body tab follows the skin tones ticked under More Emojis in the settings menu, live (`skin-tones.ts`). |
| One-click videos | `all-pages/one-click-videos` | Any page with one of the site's own videos (`.lazyYT`; the ones in what we copy start on one press anyway): an achievement's solutions (`/a150897/did-everybody-see-that-achievement`), a game's Reviews tab (`/game/Rayman-Legends-Retold/reviews`), a walkthrough page (`/game/Gears-of-War-4/walkthrough/3`), a news article (`/news/xbox-tokyo-game-show-2026-all-reveals`, with many). The forum threads looked at only link theirs. It draws nothing: a `click` listener on the document, there while the setting is on. Check it signed out, with adverts showing (site-quirks.md → "Page loading and parsing") |
| Shopping cart (cart in the header) | `all-pages/shopping-cart` | With the setting on, every page: the cart straight after the wrench, the basket straight after the settings menu (it waits for both, so it's placed right signed in and out), and an add button after each price link (`BuyRow.buyLink`), added again when the site replaces the list. Open it by clicking the cart (`.js-ta-x-shopping-cart-button`) |
| Giveaway auto opt-in | `all-pages/giveaway-auto-opt-in` | With the setting on and signed in, every page: elsewhere it fetches `/win-xbox-games` (only its entry kept, briefly, as `…/win-xbox-games#entry`); on that page it reads the page itself (its own row, Miscellaneous) |
| Default thread links | `game/forum` (`default-thread-links.ts`) | With Default Thread Type on and not All Threads, every page: every link to a game's forum that names no tab gets `?type=`, as the page loads and as links are added |

### Games

| Page | Example URL | Check | Folder |
|---|---|---|---|
| Full games list | `/games.aspx` | `GamesRegex.Test.gamesUrl` | `games-list` |
| Game hub (any game page) | `/game/<name>` | `GamesRegex.Test.gameUrl` | the Reviews tab's count (`game/extra-reviews`' `reviews-tab-count.tsx`, `countCopiedReviews`), on every game page: adds the copied reviews to the count in the Reviews tab's link (on the Reviews tab, the selected tab's span), keeping the site's `*` for an official review; show owner progress also uses `gameUrl` to recognise a game link |
| Game achievements | `/game/<name>/achievements` (optionally `?gamerid=<id>`) | `GamesRegex.Test.achievementsUrl` / `achievementsUrlWithGamerId` | `game/achievements`, plus `game/extra-guides` (its section, and the guide counts in the rows: `guide-counts.tsx`, matched per achievement by `guide-matching.ts`) and `game/shared` (collapsible groups, default status, individual progress, leaderboard link) |
| Single achievement | `/a<id>/<name>` | `AchievementsRegex.Test.achievementUrl` | `game/achievement`, plus `game/extra-guides` (its section, the guide count in the achievement's panel: `guide-counts.tsx`, and the sister sites' Related tabs: `related-tabs.tsx`) |
| Game challenges | `/game/<name>/challenges` (optionally `?gamerid=<id>`) | `GamesRegex.Test.challengesUrl` / `challengesUrlWithGamerId` | `game/challenges`, plus `game/shared` (default status, individual progress, leaderboard link) |
| Game DLC list / single DLC | `/game/<name>/dlc`, `/game/<name>/dlc/<dlc>` (optionally `?gamerid=<id>`) | `GamesRegex.Test.dlc` / `individualDlcUrl` / `dlcWithGamerId` | `game/dlc`, plus `game/extra-guides` (its section, and the guide counts in the rows: `guide-counts.tsx`) and `game/shared` (collapsible groups, default status, individual progress, leaderboard link) |
| Game reviews | `/game/<name>/reviews` (e.g. `Grand-Theft-Auto-VI`, `Gears-of-War`; `Wagon-Keep` has none; `Adventure-Time-Explore-the-Dungeon-Because-IDK` has only an official review, shown in full) | `GamesRegex.Test.reviewsUrl` | `game/reviews` (the page's entry), running `game/extra-reviews` (Extra Reviews: a feature of several game pages with its own settings group, like `game/extra-guides`), plus `game/shared` (`guide-sites/`: links, logos, tabbed section, copied text). Its section goes in the side column under the Official Site Review, once the site's late side column arrives (`?sbonly=1`); every turned-on site's review is copied to the top of `main .game-review-holder`'s `ul.posts` (made on a game with none), in tab order; the tabs only switch the side column. A game with an official review and no user reviews has no Official Site Review in the side column: the site shows the review in full in the holder (`article.newsitem`, its count a lone `*`). While a review is copied, `OfficialReview` (`OfficialReview/`, read by `readOfficialReview`: a newer review's `h2` Summary and ring, an older one's closing paragraph) draws that section above Extra Reviews and hides the full review. `ExtraReviews` keeps each site's links in `useSiteLinks` (each a `ReviewLink`), and `SiteSection` keeps each site's page on show in `useShownPosts`; switch the links in Preact DevTools for a tab's states (not linked: the ask form; importing; waiting its turn behind another of the site's pages; slow, saying where to look; nothing read, after the give-up; read: the review, a 404 ("has no review at this page"), or Gamertag Nation players with no reviews yet) |
| Game videos (clips) | `/game/<name>/videos` | `GamesRegex.Test.clipsUrl` | `game/clips` |
| Game forum | `/game/<name>/forum` (optionally `?type=…`) | `GamesRegex.Test.forum` | `game/forum`, plus `forum` (its index exports the thread filter and its settings rows) |
| Game walkthrough | `/game/<name>/walkthrough` | `GamesRegex.Test.walkthroughUrl` | `game/walkthrough` (hoverable paragraphs need a walkthrough page, e.g. `/game/Gears-of-War-4/walkthrough/1`; the walkthrough hub has none), plus `forum/view-thread/show-owner-progress` (remembers the walkthrough's thread) |
| Game price | `/game/<name>/price` | `GamesRegex.Test.priceUrl` | `game/price` (its trailer, `#trailer`: `/game/Tunic/price` has Microsoft's old address, `/game/Grand-Theft-Auto-VI/price` the new one, which plays anyway) |

- **Secret achievements** (the forum's list of them: `viewthread.aspx?tid=36122`): the site marks them `ul.ach-panels li[data-secret]` on a game's list and `.ach-panel[data-secret]` on an achievement page, with a "SECRET …" overlay until clicked (`.show`). **Only when it hides them from the viewer:** signed out, Alan Wake 2 marks 48 of its 88 (e.g. `/a410896/the-trail-of-the-writer-achievement`); a signed-in account with "Show secret achievements I don't have" on sees none marked. The built-in browser (its own profile, signed out) shows the marked markup but has no Tampermonkey, so our script doesn't run there (signed-out checks: live-site.md → "Opening a page"). **To see them hidden in the user's own Chrome:** `/customize.aspx`, Site Settings, Achievements, "Show secret achievements I don't have" (local.md says how the user keeps it). The switch saves at once (no Save button): switch it without asking, check, then switch it back and reload to confirm, as with the theme (SKILL.md → "Rules"). With it off, Alan Wake 2's `/a410896/the-trail-of-the-writer-achievement` has its panel marked.

### Guide sites (matched for import guides and reviews)

| Page | Example URL | Check | Folder |
|---|---|---|---|
| XboxAchievements game guide | `https://www.xboxachievements.com/game/<name>/guide/` | `ExternalRegex.Test.xboxAchievementsGuide` (host and path) | `game/extra-guides/read-guide-page.ts` (hands the guides over; the achievement page shows them) |
| PlaystationTrophies game guide | `https://www.playstationtrophies.org/game/<name>/guide/` (e.g. `metal-gear-solid-3-snake-eater-hd`) | `ExternalRegex.Test.playstationTrophiesGuide` (host and path) | same reader; a TrueAchievements game can link several of these |
| Gamertag Nation game guides | `https://www.gamertagnation.com/game/<name>/guides` (e.g. `lego-pirates-of-the-caribbean`) | `ExternalRegex.Test.gamertagNationGuide` (host and path) | same reader, `getGamertagNationGuides` |
| PSNProfiles trophy guide | `https://psnprofiles.com/guide/<id>-<name>` (e.g. `24224-tunic-trophy-guide`; `/guide/<id>` and `www.` redirect there) | `ExternalRegex.Test.psnProfilesGuide` (host and path) | same reader, `getPsnProfilesGuides`; a game can link several; saved and handed over by the id alone |
| XboxAchievements review | `https://www.xboxachievements.com/game/<name>/review/` | `ExternalRegex.Test.xboxAchievementsReview` | `game/extra-reviews/read-review-page.ts` (hands the review over; the Reviews tab shows it), `getReseroReview` |
| PlaystationTrophies review | `https://www.playstationtrophies.org/game/<name>/review/` | `ExternalRegex.Test.playstationTrophiesReview` | same reader; a game can link several, shown one at a time with the site's pagination |
| Gamertag Nation reviews | `https://www.gamertagnation.com/game/<name>/reviews` (not its `?filter=` views, which are read as nothing). A game nobody has rated reads 0.00 (`STAGE TOUR`), or on some new games has no average at all, only `.no-results` (`rayman-legends-retold`) | `ExternalRegex.Test.gamertagNationReviews` | same reader, `getGamertagNationReviews` |
| TrueTrophies achievement | `https://www.truetrophies.com/t<id>/<name>-trophy` (a version in an achievement's Related section) | `isOtherSisterSite` (host); the header matches only `-trophy` pages | `game/extra-guides/read-related-page.ts` (hands the page's solutions over when a game links the page; the achievement page shows them in its TrueTrophies tab) |
| TrueSteamAchievements achievement | `https://truesteamachievements.com/a<id>/<name>-achievement` (no `www.`; it redirects) | `isOtherSisterSite` (host); the header matches only `-achievement` pages | same reader |

- **A new guide site needs its pages in the script header** (`build/metadata.ts`, `match`: its guide pages, and its review pages if it has reviews), as the script reads them only where it runs; `test/repo/metadata-header.spec.ts` checks every site in `guideSiteDetails` has them. A changed `match` needs the dev script reinstalled in Tampermonkey.
- One link serves a game's guides and its review: any of the site's pages for the game gives both (`shared/guide-sites/site-pages.ts`, `guidePageFor` / `reviewPageFor`).
- Our script's console on a guide site isn't visible to you: check it worked from the TrueAchievements achievement page or Reviews tab, or add temporary `document.documentElement.dataset` markers.
- The guide site hands guides over through Tampermonkey storage; TrueAchievements moves them into its IndexedDB (`trueachievements-extra` → `imported-guides`, keyed by the guide page's address), which the page console can read and delete from: deleting a game's record there (keeping its link) brings back the row's **Import**. Reviews go the same way, into `imported-reviews` (keyed by the review page's address), and deleting a record there does the same on the Reviews tab.
- Forget a game's saved page with its row's remove link in the site's tab (on the achievement pages or the Reviews tab; it unlinks both).
- Switch a site's tab between its states with Preact DevTools (the `useSiteLinks` hook's state, in `ImportGuides` on an achievement page and in `ExtraReviews` on the Reviews tab: a record of each site's links, each a `SiteLink`): ask (no links), Import (`importing` false, nothing read), importing (`importing`), waiting its turn (`importing` and `waiting`), taking a while (`slow`), and nothing read after the give-up (`failed`).
- Saving a link opens the site's guide page (achievement pages) or review page (Reviews tab) in a background tab, so let the user click Save or Import.
- A link that isn't one of the site's guide or review pages is refused with our warning toast (`showToast`), read aloud and leaving the typed text in the box (the maintainer's ruling): the site has no alert style of its own to match, its `.alert` is only the tab count's badge.

### Gamer

| Page | Example URL | Check | Folder |
|---|---|---|---|
| Any gamer page | `/gamer/<gamertag>/…` | `GamerRegex.Test.all` | `gamer` (entry point only) |
| Gamer achievements | `/gamer/<gamertag>/achievements` | `GamerRegex.Test.gamerAchievementsUrl` | `gamer/achievements` |
| Gamer game collection | `/gamer/<gamertag>/gamecollection` | `GamerRegex.Test.gamerGameCollectionUrl` | `gamer/game-collection` (Remove Multiple Games: your own collection only, `#txtGamerID` matching the signed-in gamer; its button goes in the Multi game view's Edit values menu, `#btnMultiEditEdit_Options`, after "Changes are saved automatically"). `RemoveGames` shows its messages in the toast: switch them with the `toastMessage` signal (Toast's row), e.g. a progress message `{ text: 'Removing Cafeteria Nipponica (1 of 2)', type: 'info', progress: 0.5 }`; its own `running` state only sets the button's `aria-disabled`. A real run removes games from the collection: only with the user's OK on the exact titles; to check a run without removing anything, fake the `GameID` (live-site.md, "Faking a value in our own requests and responses") |

A gamer's games list (`/gamer/<gamertag>/games`, table `#oGamerGamesList`) and game collection (`/gamer/<gamertag>/gamecollection`) only show signed in (signed out: "Please log in to view this gamers games"). A gamer's walkthroughs (`/gamer/<gamertag>/walkthroughs`, owned) and walkthrough contributions (`/gamer/<gamertag>/walkthrough-contributions`, owned by others) are public, both table `#oWalkthroughList` (walkthrough, status, published date, owner, time, and thanks on the first), giving each walkthrough's status without opening its manage page (no ids: match by name; the public title can differ from the manage list's name). Use them to find a game in a given state for a check (part-won, fully won, not played); local.md lists the user's.

### Forums

| Page | Example URL | Check | Folder |
|---|---|---|---|
| Any forum page | `/forum/…` | `ForumRegex.Test.all` | `forum` (entry point only) |
| My threads | `/forum/viewthreads.aspx` | `ForumRegex.Test.myThreadsUrl` | `forum/my-threads`, plus `forum/shared` (thread filter) |
| Message board | `/forum/viewboard.aspx?messageboardid=<id>` | `ForumRegex.Test.viewBoardUrlWithBoardId` | `forum/view-board`, plus `forum/shared` (thread filter) |
| Thread | `/forum/viewthread.aspx?tid=<id>` | `ForumRegex.Test.viewThreadUrlWithThreadId` | `forum/view-thread` (show-owner-progress on walkthrough threads) |

Show owner progress: `OwnerProgressSection` (its own folder in the feature) owns `{ status, found, changing }` in a `useState` (`found`: the linked walkthrough and its owner's progress; `changing`: set by the "Linked walkthrough" pencil, showing the ask form, with Cancel going back). Switch `loading`, `ask` and `loaded` in Preact DevTools: in the panel, select `OwnerProgressSection` and edit its state; from the console, walk up to it from its `.ta-x-ask-loader-container` (see "Switching states"). To look the walkthrough up again, reload; to try Save on a thread that finds its own link (Gears of War, tid=286975), switch to `ask` and type the link in. A link with no published walkthrough shows our warning toast (`showToast`).

- **A walkthrough thread with show owner progress:** one the user owns, if local.md names one; the fixtures' threads: `tid=1028321`, `tid=387144`.

### News

| Page | Example URL | Check | Folder |
|---|---|---|---|
| News article | `/news/<slug>` (e.g. `/news/xbox-shocktober-sale-2026`), or `/n<id>/<title>` for older ones (e.g. `/n535/gamer-goals`); not the `/news` list | `NewsRegex.Test.newsUrl` | `news`, `news/sales` (sale articles: collapsible groups, auto sort, hide owned and unobtainable items, highlight wishlist items (reads the gamer's `/gamer/<name>/wishlist?sale=1`), hide ad rows for TA Pro, skipping the layout of off-screen tables) |
| Current Xbox Sales, Latest Products, Hot Content | `/products/xbox-sales`, `/products/latest`, `/products/hot` (cards, where the other two have a list) | `ProductRegex.Test.productListUrl` | `products`, `products/highlight-wishlist-items` (sharing sale articles' lookup and labels in `src/ui/wishlist`; Current Xbox Sales looks up what's on sale in the wishlist, the other two all of it), `products/my-wishlist-only` (a checkbox in View and Filter, which Hot Content doesn't have) |

### Miscellaneous

| Page | Example URL | Check | Folder |
|---|---|---|---|
| Win Xbox games (giveaways) | `/win-xbox-games` | `MiscellaneousRegex.Test.winXboxGamesUrl` | `all-pages/giveaway-auto-opt-in` |

### Staff (walkthrough team only)

How to reach each staff page in the state a check needs, which walkthroughs to use (the ids for this account are in local.md), and the staff features' states: [staff-pages.md](staff-pages.md).

| Page | Example URL | Check | Folder |
|---|---|---|---|
| Manage walkthrough | `/staff/walkthrough/managewalkthrough.aspx` (optionally `?walkthroughid=<id>`) | `StaffRegex.Walkthroughs.Test.manageWalkthroughUrl` / `manageWalkthroughUrlWithWalkthroughId` | `staff/walkthrough/manage-walkthrough` (the `ManageWalkthrough` controller moves the right sidebar panels into its container, tags the list, and moves the Action items into the buttons row; its `ManageWalkthroughTableLinks` renders `TableLinks` while the setting is on, which owns the table links' state, switched in Preact DevTools; a GET of `?walkthroughid=<id>` works for a walkthrough the account can manage, local.md) |
| Walkthrough page | `/staff/walkthrough/walkthroughpage.aspx` | `StaffRegex.Walkthroughs.Test.walkthroughPageUrl` | `staff/walkthrough/walkthrough-page` (a GET works: `?walkthroughid=<id>&walkthroughpageid=<page id>` for a long page has Edit/Unlock buttons, a lock notice and scrolls; page 0 is short and has none; ids in local.md). The `WalkthroughPage` controller owns the container and its options (sticky history, team button, buttons moved left, lock highlight), each a setting |
| Edit walkthrough page (TinyMCE) | `/staff/walkthrough/editwalkthroughpage.aspx` | `StaffRegex.Walkthroughs.Test.editWalkthroughUrl` | `staff/walkthrough/edit-walkthrough-page` (the image selector's `ImprovedImageSelector` closes it (the site opens it with an inline `display: block`) and gives each image `ImageActions` (insert with caption, delete) over `image-handler.ts`, which reads and posts the site's upload window; the editor's parts share one `editorLoaded` promise) |
| Walkthrough preview | `/staff/walkthrough/walkthroughpreview.aspx?walkthroughid=<id>`, `/staff/walkthrough/walkthroughpagepreview.aspx?pageid=<id>` | `StaffRegex.Walkthroughs.Test.preview` (either preview, with or without its id; the two id checks, `walkthroughPreviewUrlWithWalkthroughId` / `walkthroughPagePreviewUrlWithPageId`, are what it reads by). Also on the manage page and the walkthrough page: drops its cached copies of that walkthrough's manage page and preview | `staff/walkthrough/walkthrough-preview` |

Game pages to check DLC and challenges with (the maintainer's pick): **Gears of War 4** (`/game/Gears-of-War-4/dlc`: 6 DLC groups, each collapsible, with progress as X/Y for an account that has played it; `/game/Gears-of-War-4/challenges`: the base game's progress as X/Y). The Crew's DLC page has no DLC group headers, so nothing to collapse.

Game forum default thread: with it on (not All Threads), links to a game's forum without a tab get `?type=<value>` on every page (`game/forum/default-thread-links.ts`), so the hub's Forum tab opens straight on it; a forum reached another way (a typed URL, a bookmark) still clicks the tab once. Clips default status posts back once for all four dropdowns: confirm with `read_network_requests` (one POST of the videos URL). Both, and the default status on achievements / challenges / DLC, apply only on a fresh arrival (`isFreshArrival()` in `page/arrival.ts`, which the manage walkthrough page's table links use too): a filter's post back and a forum tab load the page from its own pathname, so a pick made by hand sticks, and a reload counts as staying. To see a default apply again, arrive from another page (the game's hub), not by reloading. The default status and default thread click as soon as their control is parsed; the entry point then skips its list tasks for that load.

Pages for checking the defaults and the list waits: which game posts back depends on the account: one the user has part-won posts back to a default status, one fully won never does, and one not played has no status filter (local.md → "Games this account has played" lists the user's, e.g. Gears of War 4, 164 achievements, 6 DLC). **Halo: The Master Chief Collection** (700 achievements, its forum 40 threads a page) is the long list. With "Sort by won first" on (local.md says whether the user has it), unwon achievements come last.
