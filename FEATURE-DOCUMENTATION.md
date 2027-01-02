# Feature Documentation

Most settings apply straight away: turn one on and it takes effect, turn it off and the page goes back to how it was. The few that need a reload say so when you close the menu. Default filters apply the next time you open the page, as a reload keeps the filter you're on.

An **Override** setting gives its page its own copy of the settings it lists, shown under it; while it's off, the page follows the shared ones. Each copy keeps what you chose.

# General

### Sticky Header

Keeps the header at the top of the page, hiding it as you scroll down and showing it again as you scroll up. **Remain Stuck** keeps it showing all the time. While one of the header's menus (Gaming, Community, My Links) is open, the header stays where it is. **Fit Menus To Window** adds columns to those menus when they're too tall for the window: just enough to show the whole menu, up to three, each heading kept with its links. Each column is only as wide as its links need, with short links sharing a line, and the menu scrolls when even three columns are too tall. A menu that fits stays as the site has it.

### More Emojis

Adds unicode emojis to the site's own, in forum replies and quick replies, direct messages, news quick replies, a solution's add-comment page and an achievement's comment box.

The thumbs under it choose the skin tones the picker shows: tick a tone to add its emojis, starting with yellow. An emoji of two people in different tones shows once both tones are ticked, and one that comes in no skin tone (a face, a flag) always shows, so with none ticked those are all that's left.

### Play Videos With One Click

Plays the site's YouTube videos (in solutions, walkthroughs, reviews and news articles) on the first click. Without it, the first click may only load the player, which then waits for a second. It also stops the browser taking a video away as an advert ("Ad removed"), which can happen when the site shows you adverts. YouTube doesn't count videos that start by themselves as views, so one played this way may not count for its owner. Videos in the guides and reviews the script adds always start on the first click.

### Auto Opt In To Giveaways

Enters you into the site's daily Xbox game giveaway, at most once an hour while you browse (once across several tabs), and tells you when you've been entered. You need to be signed in.

### Shopping Cart

Adds a **+** beside each price on the Current Xbox Sales, Latest Products and Hot Content pages, in sale articles, on price and product pages, in the Hot Content box and in a game's Purchase Options. Press it to put the item in your basket, which then looks up any details the page doesn't show, and press the green tick it turns into to take it out again. A sale article showing **All regions** has none, as no one price there is yours: choose your region to get them back. The cart in the header shows how many items you have, and opens the basket.

The basket shows each item's price, discount and when its sale ends, with a game's TA score, achievements, completion time and rating. A product of several games lists them under it, and a game that's also in one of your bundles says so. The total and what you save count everything except items whose sale has ended, with a total for each currency. An item whose sale has ended stays, its picture, details and price dimmed, at its normal price.

**Open all in store** opens everything except items whose sale has ended on the Xbox store, each in its own tab, asking first if there are more than five. It goes through TrueAchievements' own store links, so the site is still credited. **Clear basket** empties it, asking first. Opening the basket never loads anything from the site, so an item not checked for a week says so. An item gets a refresh icon under its cross only when checking it again could help: its sale has ended, its sale's end or its picture isn't known, it hasn't been checked for a week, or its last check failed. The icon turns while the item is checked, and is greyed out for a minute after. It checks that one item.

## Fallbacks

What to do when TrueAchievements' "Just a moment…" check stops the script loading a page a feature needs (your wishlist for a sale article's highlights, a game's guides, a thread owner's progress). The script asks once more after a moment first, and if the page still can't be loaded, a message says so with a link to it, named by its address, until you dismiss it: open it to pass the check, then reload. The shopping cart's lookups are the exception: a blocked one isn't asked again, its item says it couldn't get full details, and no more are made for a minute.

### Load Blocked Pages In A Background Tab

On by default. Loads a blocked page in a background tab instead, where your browser passes the check as on any visit; the tab closes by itself once the page is read, or after a minute if the check needs a click. Only pages the script reads are loaded this way, never anything it sends.

# Forums

### Hide Threads By Keyword

Hides threads whose titles match your keywords, on message boards, My Threads and game forums.

## My Threads

### Override Forum Settings

Gives My Threads its own Hide Threads By Keyword.

## Walkthrough Threads

### Show Walkthrough Information

Shows a walkthrough thread's walkthrough in the side column: the gamers involved and its thanks once published. If the walkthrough can't be found, or isn't published yet, it asks for its link (to any of its pages, as its full address or one starting `/game/…`).

A "Linked walkthrough" line shows which walkthrough it's linked to, with a pencil to change it. Visiting a walkthrough's own page also links its thread.

# Gamer

## Achievements

### Add Group By Game Button

Adds a button to "My unlocked achievements" that groups the page's achievements by game, alphabetically; turning the setting off puts the site's order back. It's unstyled for now, so if you have ideas for how it should look - let me know!

## Game Collection

### Remove Multiple Games

In your game collection's Multi game view (View and Filter), adds Remove from collection to Edit values, removing every selected game you haven't started (no achievements won and no Started date, as the site's Started filter has it), in one go, without asking first. Started games are left in, as are games selected on another page of the list, in image view, or with the Achievements or Started column hidden, since their progress can't be seen. Games are removed one at a time, a few seconds apart, about as fast as removing them by hand. A toast shows the game being removed and how far along it is (e.g. "Removing Halo 5 (2 of 5)", with a bar along its bottom), then how many were removed, naming the game if one couldn't be, or how many if more than one couldn't, and saying how many were left in and why. Games that couldn't be removed are ticked again, ready to try again.

# Games

### Add Not In Collection Button

Adds a button to the "Full Xbox Games List" that highlights the games on the page that aren't in your collection; turning the setting off takes it away. It's unstyled for now, so if you have ideas for how it should look - let me know!

## Achievements

### Show Progress As XX/XX

Shows the progress for a game and each DLC as xx/xx rather than only the totals. Games without DLC aren't covered yet - should they be? Let me know!

### Collapsible Groups

Adds a collapse button to the game's and each DLC's header, so a long list can be folded away group by group.

### Leaderboard Links

Makes each achievement's tracked gamers bar a link to its leaderboard. Challenges and DLC follow this setting unless they override it below. On narrow screens the site's own bar stays as it is.

### Default Status

Picks your chosen status filter when you arrive at a game's achievements page.

## Challenges

### Override Achievement Settings

Gives challenges their own Show Progress As XX/XX and Leaderboard Links.

### Default Status

Picks your chosen status filter when you arrive at a game's challenges page.

## Forums

### Override Forum Settings

Gives game forums their own Hide Threads By Keyword.

### Default Thread Type

Picks your chosen thread type when you open a game's forum without one; a link to a particular tab keeps it.

## Clips

### Default Filters

Picks your chosen filters when you arrive at a game's clips page.

## Walkthrough

### Highlight Progress On Hover

Hover over a paragraph in a game's walkthrough to highlight your progress in it.

## DLC

### Override Achievement Settings

Gives DLC their own Show Progress As XX/XX, Collapsible Groups, Leaderboard Links and Default Status.

## Price

### Fix Broken Trailers

On by default. Plays the trailer on a game's price page when Microsoft has moved it and TrueAchievements still has its old address, where the player opens but never starts. Nothing is loaded until you press the trailer, and one that already works is left alone. If one is already stuck when you turn this on, press it again and it plays, with no need to reload the page.

## Extra Guides

### Show XboxAchievements.com / GamertagNation.com / PlaystationTrophies.org / PSNProfiles.com Guides

Adds guides from [XboxAchievements.com](https://www.xboxachievements.com/), [GamertagNation.com](https://www.gamertagnation.com/), [PlaystationTrophies.org](https://www.playstationtrophies.org/) and [PSNProfiles.com](https://psnprofiles.com/) to an achievement's solutions. Each site has its own setting and its own tab in the side column of a game's achievements, DLC and achievement pages.

1. In the site's tab, paste the game's guide page from that site, or any of its pages for the game (e.g. `https://www.xboxachievements.com/game/mass-effect/guide/`), and click **Save**. The link is shared with Extra Reviews: changing or removing it in either changes it in both. On PSNProfiles, paste one of the game's trophy guides (e.g. `https://psnprofiles.com/guide/24224-tunic-trophy-guide`): a game can have several, and a DLC pack's guide is a guide of its own.
2. The guide page opens in a background tab, its guides are read, and the tab closes itself (a loader and "Importing…" show meanwhile, with where to look if it takes a while).
3. Each of the game's achievement pages then shows the site's guide at the top of its solutions, matched by the achievement's name. It shows who wrote it (the guide page's author on XboxAchievements and PlaystationTrophies, or the member who posted it on Gamertag Nation, or the guide's authors on PSNProfiles, each linking to their profile; or the site's name, where its page names no one), and its comment count (XboxAchievements, PlaystationTrophies) or its helpful and not helpful votes (Gamertag Nation) as the site's own solutions show theirs, each opening the guide on its site. Pictures that text wraps around sit in the middle of the text beside them, and YouTube videos and embedded playlists play on the page, including videos the guide gives only as an address (one in the middle of a sentence stays a link). Where a site has several guides covering the achievement, they show one at a time, with the site's pagination in the solution's top bar: PSNProfiles' guides in the order they're linked, and Gamertag Nation's members in the order its guide page lists them.

In the tab, **+** adds another page (PlaystationTrophies, for a game split in two there, and PSNProfiles, for another guide), the pencil changes the page, **×** removes it with its guides, and **Import** shows for a page whose guides haven't been read yet.

- Each achievement's guide count ("1 guide", "2 guides", on the achievements and DLC pages and the achievement page) includes the guides copied in: "Add a guide" becomes "1 guide", and on a game you haven't played, an achievement the site has no guide for gets a count of its own.
- Where a guide page has several achievements under one title (a game's and its DLC's, such as Age of Empires II's Persian Victory), each guide goes to the achievement whose description matches. Some descriptions change once an achievement is won ("Win a game playing as the Poles" becomes "Won a game playing as the Poles"), so either wording matches. Where achievements share the description too (Area 86's two Inside the Converter), the guide goes to the one with its gamerscore, which only XboxAchievements shows. Guides linking the same achievement on the site (Gamertag Nation members' guides to one achievement) stay that achievement's, which pages through them. Where nothing tells them apart (Gamertag Nation gives no descriptions), the achievement's tab for that site asks which is its, showing each guide's description and the start of its text: **This one** picks it (a screen reader also hears which guide it's for), the others go to the achievements sharing the title, and **Choose again** takes the pick back. Where a site has only one guide with a title several of the game's achievements share, it goes to the achievement it fits in the same way and shows on no other; if nothing settles it, each achievement's tab offers it (**Link this guide**), and once linked to one, the others stop offering it. The titles come from the game's achievements page. If that's the page you're on, and it lists every achievement (it isn't filtered or set to Won or Not Won, and you haven't saved Owned or None as its DLC choice), they're read from it; otherwise it's downloaded, at most once a day, as a signed-out visitor sees it, which a saved DLC choice doesn't cut short. If they can't be read, a guide whose description doesn't match is offered the same way. Until one is chosen or linked, those guides aren't counted, and a warning shows after the achievement's guide count (on a list, it links to the achievement's page). If the game's achievements page takes more than a second to answer, the section shows without waiting for it, and the guides that need it join once it has.
- Visiting a guide page yourself also reads its guides again.
- If the background tab doesn't close, switch to it: the site may want you to confirm you're not a bot. After two minutes the import stops, closes the tab and says nothing was read: **Import** tries again. A site imports one page at a time: the others say "Waiting…" until it finishes.
- Gamertag Nation links in the old `games.php` form won't import: use its `/game/<name>/guides` page.
- A PSNProfiles guide's PlayStation buttons show as the Xbox buttons in their place (Cross as A, L1 as LB, Options as Menu). A trophy the guide covers only in its roadmap has no guide of its own, so none shows. Its roadmap, tips, tags (Missable…) and summary (difficulty, playthroughs, hours) aren't copied.

### Show Related TrueAchievements.com / TrueTrophies.com / TrueSteamAchievements.com Guides

Adds the guides from an achievement's other versions, on [TrueAchievements.com](https://www.trueachievements.com/), [TrueTrophies.com](https://www.truetrophies.com/) and [TrueSteamAchievements.com](https://www.truesteamachievements.com/), to its solutions. Each site has its own setting and its own tab in the side column of an achievement's page (not a game's achievements or DLC pages: the versions come from the page's Related section).

1. The site's tab lists the achievement's versions on that site that have guides (e.g. Grand Theft Auto V (Xbox 360), Grand Theft Auto V Enhanced (PC)). Nothing is read until you click a version's **Import**.
2. A TrueAchievements version's guides are read straight away. TrueTrophies and TrueSteamAchievements don't let the script fetch their pages, so the version's page opens in a background tab, its guides are read, and the tab closes itself.
3. The site's guides then show at the top of the achievement's solutions, every imported version's together, one at a time with the site's pagination: the highest scored first (up votes less down votes), the oldest first among the same score. Each says which version it came from ("The guide was imported from Grand Theft Auto V (PS4) - TrueTrophies.com") and shows who wrote it, its votes and its comments, as the site shows them. Spoilers open with a click.

- The achievement's guide count on its page includes the imported versions' guides.
- An imported version's **×** removes it with its guides, and its **Import** shows again.
- Visiting an imported version's page yourself reads its guides again. Other versions' pages are never read, so browsing TrueTrophies or TrueSteamAchievements stores nothing.
- If a TrueTrophies or TrueSteamAchievements background tab doesn't close, switch to it: the site may want you to confirm you're not a bot (the side column's tab says where to look if it takes a while). After two minutes the import stops, closes the background tab and says nothing was read: **Import** tries again. A site imports one version at a time: the others say "Waiting…" until it finishes.
- Reviews from the related versions aren't imported, only their guides.

## Extra Reviews

### Show XboxAchievements.com / GamertagNation.com / PlaystationTrophies.org Reviews

Adds the review from [XboxAchievements.com](https://www.xboxachievements.com/) or [PlaystationTrophies.org](https://www.playstationtrophies.org/), or the players' reviews from [GamertagNation.com](https://www.gamertagnation.com/), to a game's Reviews tab. Each site has its own setting and its own tab in the side column of the Reviews tab.

1. In the site's tab, paste a link to the game on that site: its guide, its review or any of its pages (e.g. `https://www.xboxachievements.com/game/grand-theft-auto-6/`), and click **Save**. A link already saved for Extra Guides is used straight away.
2. The review page opens in a background tab, the review is read, and the tab closes itself (a loader and "Importing…" show meanwhile, with where to look if it takes a while).
3. The tab shows the site's verdict and score, and the review is copied to the top of the Reviews tab's reviews. Every site turned on has its review copied there, in the tabs' order, as Extra Guides does with guides.

Scores show in the same ring as TrueAchievements' own reviews, with each site's own number: a percentage on XboxAchievements and PlaystationTrophies, a rating out of 5 on Gamertag Nation. XboxAchievements and PlaystationTrophies also show their members' community rating (stars out of 10) in a second ring beside the staff score. Under the ring, a staff review's sub-scores (Audio, Visuals…) show as bars (click a name to read what the review says about it), and Gamertag Nation's breakdown of its players' ratings (the share at each star) the same way.

- A site with several reviews for a game (PlaystationTrophies, for a game split into several there, or Gamertag Nation's players) shows one at a time, with the site's pagination above it to step through them. A copied review's left column is laid out as a TrueAchievements review's: the site's logo, the reviewer (a staff writer, or the player) linking to their page on the site (or the site's name, where the review names no one), the date written as TrueAchievements writes its own (hidden on a small screen, as the site hides its own), and the site it was imported from; a player's rating shows at the end, as TrueAchievements' own reviews do.
- One link per site serves both a game's guides and its review: changing or removing it in either section changes it for both.
- A Gamertag Nation game nobody has rated yet says so, with no score (the site's 0.00 isn't one).
- A picture the site centres on its own line (a score picture, say) stays centred in the copy, and pictures that text wraps around sit in the middle of the text beside them. YouTube videos and embedded playlists in a staff review play on the page, including videos the review gives only as an address (one in the middle of a sentence stays a link).
- Gamertag Nation's list shortens each review: **Read more** opens the whole review there. Its title isn't shown, and an older review whose punctuation the site serves garbled (itâ€™s) shows as it was written (it’s).
- A Gamertag Nation review shows its up votes, down votes and comments above it, as TrueAchievements' own reviews show theirs; each opens the review on Gamertag Nation, where it can be voted on and commented.
- The Reviews tab's count, on each of the game's pages, includes the reviews copied in (keeping its **\*** for an official review).
- A game with an official review and no user reviews shows the official review in full on its Reviews tab. While a review is copied in, the side column shows the Official Site Review section instead, as on a game with user reviews (its summary, its score where it has one, and **Read full review**), and the copied review takes the full review's place.
- "Not found" means the site has no review at that address: if the game has another address there, change the link.
- Visiting a review page yourself also reads its review again. Removing a link forgets its review (unless another game links the same page), so adding it back reads it afresh, as Extra Guides does with guides.

# News

## Sales

### Default Sort

Sorts the sales page the way you choose.

### Hide Owned Items

Hides what you already own. Other editions of a game you own (a Deluxe Edition, say) are hidden too, as there's no way to tell which edition you own. Your games are checked at least once a day.

### Hide Unobtainable Items

Hides items with unobtainable achievements.

### Highlight Wishlist Items

Tags the games and DLC on your wishlist with "Wishlist" in sale tables. What's on sale from your wishlist is checked at least once an hour.

### Include Bundles With Wishlist Items

Also tags the editions, bundles and passes that include something on your wishlist, with "Contains wishlist".

### Collapsible Groups

Lets sale tables be collapsed and expanded.

### Ad Rows (TA Pro, no setting)

Hides the empty rows TA Pro leaves where adverts were, which otherwise gather at the top of a sorted table.

# Products

### Highlight Wishlist Items

Tags the games and DLC on your wishlist with "Wishlist" on the Current Xbox Sales, Latest Products and Hot Content pages, as News' setting of the same name does in sale articles. The tag is beside the item's Game, Add-on or Bundle badge, or its name where there's no badge. It keeps tagging as you search, filter and change page. Your wishlist is checked again once an hour has passed.

### Include Bundles With Wishlist Items

Also tags the editions, bundles and passes that include something on your wishlist, with "Contains wishlist".

### My Wishlist Only

Adds a "My wishlist only" checkbox to the View and Filter dropdown on Current Xbox Sales and Latest Products (Hot Content has no such dropdown), showing only what's on your wishlist and the products that include it. It works without the tags, and starts unticked each time you open the page.

# Staff

## Edit Walkthrough

### Improved Image Selector

Gives the image selector a cleaner look, with the add image link fixed at the top.

Each image shows its name under it and, in its top right corner as the site's upload window shows them, Insert with caption (the image with its name under it, once the page is saved) and Delete image. Delete is only on your own uploads and asks first; the image leaves the list at once, with no reload.

A newly uploaded image can take the site a minute or two to prepare. Until then a placeholder shows, and the image takes its place once it's ready, for up to three minutes from when you first open the selector, with no refresh.

### Show Autosave Notifications

Shows a notification each time the walkthrough autosaves, saying whether it worked, or that you're signed out (in another tab, for example), so you can sign in again before you press Save.

### Restart Autosaving After A Failure

Keeps the walkthrough autosaving after one fails, when your connection drops for example: it tries again every 30 seconds until one works. Without it, the site stops autosaving at the first failure until you reload the page. Works with or without Show Autosave Notifications.

### Leave Table Colours Empty

Starts Table properties with no Border color or Background color when the table has none, so Ok sets only what you pick. Without it, both start at white, and Ok sets them even if you change nothing. Cell and Row properties always leave an empty colour empty.

### Editor Tweaks (no setting)

- The editor's toolbar stays under the header as you scroll.
- A light and dark theme toggle for the editor and its image selector, following the site's theme until you pick one. Your pick then stays, whatever the site's theme.
- An icon for the toolbar's Select all button, which the site's editor leaves blank, and a trophy for Add Achievement that shows in the dark theme too.
- Long image URLs in a table wrap when they'd make the editor scroll sideways. The saved walkthrough is unchanged.
- A black page background, as on the other walkthrough team pages.
- Text color and Background color pick from the site's colours, or any colour from the picker.
- A Controller Buttons menu, an Insert Xbox captures button and a Source Code button.
- A colour picker for Table, Cell and Row properties' Border and Background colours.

## Manage Walkthrough

### Clickable Table Links

Makes the achievements, games and gamers in its tables link to their pages. For a walkthrough of a game stack (a game and its GFWL version, say), each achievement is named with its version, then links to its other versions' pages, as in Longevity (X360), (GFWL). An achievement only one version has is named with that version alone, as in Longevity (GFWL). Achievements the walkthrough's games have that its table doesn't list are added to it, each in its own row, even two a game names alike.

### Add Missing Buttons

Stops buttons like add page and edit page going missing while you add or edit pages, and keeps each page's order dropdown and delete cross in the Pages list while a page is open (In progress walkthroughs only), as the site shows them with no page open. Delete still asks first.

### Auto Select First Walkthrough

Selects the first walkthrough in the list when none is selected.

### Default Status

Picks your chosen walkthrough status when none is selected and no walkthrough is open.

### Page Layout (no setting)

- An achievement listed on several pages shows as one row, with all its pages and the total corrected.
- With a walkthrough open, its tabs show once (the site lists them twice).
- The Pages list scrolls as one, its heading staying in view, so its columns line up.
- The side panels sit in a column of their own, and the Action menu's items show as buttons.
- The achievements' names get the room of the table's empty last column, so most fit on one line.
- A black page background, as on the walkthrough page and preview.

## Walkthrough Page

### Stick Page History To The Left

Keeps the left sidebar in view, with its editing buttons and links.

### Move Buttons To The Left

Moves the page's right-hand buttons into the left sidebar, handy with Stick Page History To The Left.

### Add Walkthrough Team Button

Adds a button to the left sidebar for the manage walkthrough page (editors don't get one otherwise).

### Highlight Page Locked Message

Makes the page locked message stand out.

### Page Layout (no setting)

- The page history and the preview sit side by side.
- A black page background.

## Walkthrough Preview

### Fill In Side Column

Fills in the preview's side column, so it looks as the walkthrough will. Works for walkthroughs "In progress", "Ready for review", "Ready for publish" or "Published".

If it doesn't know a page preview's walkthrough yet, it asks for the walkthrough id once. Its details are kept for 4 hours, so a published walkthrough's thanks count can be up to 4 hours old; saving or deleting something on the walkthrough's manage page (or reloading it, or its walkthrough page) refreshes them, while just looking keeps them.

### Page Layout (no setting)

- The previous and next page links are stacked.
- A black page background.
