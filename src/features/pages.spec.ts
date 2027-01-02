import * as taxLib from '@ta-x-lib';
import { setHtml, stillParsing, tick, withoutBody } from '@ta-x-test';

import allPages from './all-pages';
import emojis from './all-pages/emojis';
import fallbacks from './all-pages/fallbacks';
import giveawayAutoOptIn from './all-pages/giveaway-auto-opt-in';
import oneClickVideos from './all-pages/one-click-videos';
import shoppingCart from './all-pages/shopping-cart';
import stickyHeader from './all-pages/sticky-header';
import forum from './forum';
import myThreads from './forum/my-threads';
import filterMyThreads from './forum/my-threads/filter-threads';
import viewBoard from './forum/view-board';
import filterBoard from './forum/view-board/filter-threads';
import viewThread from './forum/view-thread';
import showOwnerProgress from './forum/view-thread/show-owner-progress';
import rememberWalkthroughThread from './forum/view-thread/show-owner-progress/remember-walkthrough-thread';
import game from './game';
import achievement from './game/achievement';
import achievements from './game/achievements';
import * as onAchievements from './game/achievements/collapsible-groups';
import { changeToDefaultStatus as achievementsStatus } from './game/achievements/default-status';
import { individualProgress as achievementsProgress } from './game/achievements/individual-progress';
import { leaderboardLinks as achievementsLeaderboardLinks } from './game/achievements/leaderboard-links';
import challenges from './game/challenges';
import { changeToDefaultStatus as challengesStatus } from './game/challenges/default-status';
import { individualProgress as challengesProgress } from './game/challenges/individual-progress';
import { leaderboardLinks as challengesLeaderboardLinks } from './game/challenges/leaderboard-links';
import clips from './game/clips';
import { changeToDefaultStatus as clipsStatus } from './game/clips/default-status';
import dlc from './game/dlc';
import * as onDlc from './game/dlc/collapsible-groups';
import { changeToDefaultStatus as dlcStatus } from './game/dlc/default-status';
import { individualProgress as dlcProgress } from './game/dlc/individual-progress';
import { leaderboardLinks as dlcLeaderboardLinks } from './game/dlc/leaderboard-links';
import { overrideAppliedLive } from './game/dlc/override-applied-live';
import { importGuides } from './game/extra-guides';
import { countCopiedReviews, importReviews } from './game/extra-reviews';
import gameForum from './game/forum';
import { changeToDefaultThread } from './game/forum/default-thread';
import { linkForumsToDefaultThread } from './game/forum/default-thread-links';
import { filterThreads as filterGameForum } from './game/forum/filter-threads';
import price from './game/price';
import trailerFallback from './game/price/trailer-fallback';
import reviews from './game/reviews';
import walkthrough from './game/walkthrough';
import hoverableParagraphs from './game/walkthrough/hoverable-paragraphs';
import gamer from './gamer';
import gamerAchievements from './gamer/achievements';
import { addGroupByGameButton } from './gamer/achievements/add-group-by-game-button';
import gameCollection from './gamer/game-collection';
import { addRemoveGames } from './gamer/game-collection/add-remove-games';
import gamesList from './games-list';
import { addHighlightGamesNotInCollectionButton } from './games-list/add-highlight-games-not-in-collection-button';
import news from './news';
import sales from './news/sales';
import products from './products';
import highlightWishlistItems from './products/highlight-wishlist-items';
import myWishlistOnly from './products/my-wishlist-only';
import staffWalkthrough from './staff/walkthrough';
import editWalkthrough from './staff/walkthrough/edit-walkthrough-page';
import { autoSaveNotification } from './staff/walkthrough/edit-walkthrough-page/auto-save-notification';
import { improveImageSelector } from './staff/walkthrough/edit-walkthrough-page/improved-image-selector';
import { restartAutosave } from './staff/walkthrough/edit-walkthrough-page/restart-autosave';
import { themeEditorEarly, tinymce } from './staff/walkthrough/edit-walkthrough-page/tinymce';
import manageWalkthrough from './staff/walkthrough/manage-walkthrough';
import styles from './staff/walkthrough/styles';
import walkthroughPage from './staff/walkthrough/walkthrough-page';
import walkthroughPreview from './staff/walkthrough/walkthrough-preview';

// The steps that can post the page back before anything starts; each has its own spec
vi.mock('./game/achievements/default-status', () => ({
  changeToDefaultStatus: vi.fn(async () => false)
}));
vi.mock('./game/challenges/default-status', () => ({
  changeToDefaultStatus: vi.fn(async () => false)
}));
vi.mock('./game/dlc/default-status', () => ({ changeToDefaultStatus: vi.fn(async () => false) }));
vi.mock('./game/forum/default-thread', () => ({
  changeToDefaultThread: vi.fn(async () => false)
}));

type Task = () => unknown;
// Each batch by its name, and the tasks in it by theirs
type Batches = Record<string, Record<string, Task>>;

interface Page {
  name: string;
  url: string;
  // What the page starts, beside what every page does
  starts: Batches;
  // The step before them that can post the page back (picking a default status or tab)
  postsBack?: Task;
}

// The feature entry points inside another's batch: each checks its own page, so these run and the rest are stubbed
const forumPages = {
  'forum:my-threads': myThreads,
  'forum:view-board': viewBoard,
  'forum:view-thread': viewThread
};
const gamePages = {
  'game:achievement': achievement,
  'game:achievements': achievements,
  'game:challenges': challenges,
  'game:clips': clips,
  'game:dlc': dlc,
  'game:forum': gameForum,
  'game:price': price,
  'game:reviews': reviews,
  'game:walkthrough': walkthrough
};
const gamerPages = { 'gamer:achievements': gamerAchievements, 'gamer:game-collection': gameCollection };
const staffPages = { 'staff:walkthrough:edit-walkthrough-page': editWalkthrough };
const entries = new Set<Task>(
  [forumPages, gamePages, gamerPages, staffPages].flatMap((pages) => Object.values<Task>(pages))
);

const everyPage: Batches = {
  'All Pages': {
    'all-pages:sticky-header': stickyHeader,
    'all-pages:emojis': emojis,
    'all-pages:one-click-videos': oneClickVideos,
    'all-pages:giveaway-auto-opt-in': giveawayAutoOptIn,
    'all-pages:shopping-cart': shoppingCart,
    'all-pages:fallbacks': fallbacks
  },
  Game: {
    ...gamePages,
    'game:forum-links': linkForumsToDefaultThread,
    'game:reviews-tab-count': countCopiedReviews
  }
};
const staffBatch = {
  ...staffPages,
  'staff:walkthrough:manage-walkthrough': manageWalkthrough,
  'staff:walkthrough:walkthrough-preview': walkthroughPreview,
  'staff:walkthrough:walkthrough-page': walkthroughPage
};

const pages: Page[] = [
  { name: "a game's hub", url: '/game/Sea-of-Thieves', starts: {} },
  { name: 'the forums', url: '/forum/forums.aspx', starts: { Forum: forumPages } },
  {
    name: 'my threads',
    url: '/forum/viewthreads.aspx',
    starts: { Forum: forumPages, 'My Threads': { 'forum:my-threads:filter-threads': filterMyThreads } }
  },
  {
    name: 'a board',
    url: '/forum/viewboard.aspx?messageboardid=12',
    starts: { Forum: forumPages, 'View Boards': { 'forum:view-board:filter-threads': filterBoard } }
  },
  {
    name: 'a thread',
    url: '/forum/viewthread.aspx?tid=1028321',
    starts: {
      Forum: forumPages,
      'Forum Walkthroughs': { 'forum:view-thread:show-owner-progress': showOwnerProgress }
    }
  },
  {
    name: "a game's walkthrough",
    url: '/game/Mad-Riders/walkthrough',
    starts: {
      Forum: forumPages,
      'Game Walkthroughs': { 'forum:view-thread:remember-walkthrough-thread': rememberWalkthroughThread },
      'Game Walkthrough': { 'game:walkthrough:hoverable-paragraphs': hoverableParagraphs }
    }
  },
  {
    name: 'an achievement',
    url: '/a450621/bring-it-to-the-wrong-fight-achievement',
    starts: { 'Game Achievement': { 'game:achievement:extra-guides': importGuides } }
  },
  {
    name: "a game's achievements",
    url: '/game/Sea-of-Thieves/achievements',
    starts: {
      'Game Achievements': {
        'game:achievements:individual-progress': achievementsProgress,
        'game:achievements:extra-guides': importGuides,
        'game:achievements:achievement-leaderboard-link': achievementsLeaderboardLinks,
        'game:achievements:collapsible-groups': onAchievements.collapsibleGroups
      }
    },
    postsBack: achievementsStatus
  },
  {
    name: "a game's challenges",
    url: '/game/Sea-of-Thieves/challenges',
    starts: {
      'Game Challenges': {
        'game:challenges:individual-progress': challengesProgress,
        'game:challenges:achievement-leaderboard-link': challengesLeaderboardLinks
      }
    },
    postsBack: challengesStatus
  },
  {
    name: "a game's clips",
    url: '/game/Sea-of-Thieves/videos',
    starts: { 'Game Clips': { 'game:clips:change-to-default-status': clipsStatus } }
  },
  {
    name: "a game's DLC",
    url: '/game/Gears-of-War-3/dlc',
    starts: {
      'Game DLC': {
        'game:dlc:individual-progress': dlcProgress,
        'game:dlc:achievement-leaderboard-link': dlcLeaderboardLinks,
        'game:dlc:extra-guides': importGuides,
        'game:dlc:collapsible-groups': onDlc.collapsibleGroups,
        'game:dlc:override-applied-live': overrideAppliedLive
      }
    },
    postsBack: dlcStatus
  },
  {
    // It has no groups to count or collapse, so neither of those
    name: "one DLC's own page",
    url: '/game/Gears-of-War-3/dlc/Horde-Command-Pack',
    starts: {
      'Game DLC': {
        'game:dlc:achievement-leaderboard-link': dlcLeaderboardLinks,
        'game:dlc:extra-guides': importGuides,
        'game:dlc:override-applied-live': overrideAppliedLive
      }
    },
    postsBack: dlcStatus
  },
  {
    name: "a game's forum",
    url: '/game/Sea-of-Thieves/forum',
    starts: { 'Game Forum': { 'game:forum:filter-threads': filterGameForum } },
    postsBack: changeToDefaultThread
  },
  {
    name: "a game's reviews",
    url: '/game/Sea-of-Thieves/reviews',
    starts: { 'Game Reviews': { 'game:reviews:extra-reviews': importReviews } }
  },
  {
    name: "a game's price",
    url: '/game/Tunic/price',
    starts: { 'Game Price': { 'game:price:trailer-fallback': trailerFallback } }
  },
  { name: "a gamer's page", url: '/gamer/Gamertag', starts: { Gamer: gamerPages } },
  {
    name: "a gamer's achievements",
    url: '/gamer/Gamertag/achievements',
    starts: {
      Gamer: gamerPages,
      'Gamer Achievements': { 'gamer:achievements:add-group-by-game-button': addGroupByGameButton }
    }
  },
  {
    name: "a gamer's game collection",
    url: '/gamer/Gamertag/gamecollection',
    starts: {
      Gamer: gamerPages,
      'Gamer Game Collection': { 'gamer:game-collection:add-remove-games': addRemoveGames }
    }
  },
  {
    name: 'the games list',
    url: '/games.aspx',
    starts: {
      'Games List': {
        'games-list:add-highlight-games-not-in-collection-button': addHighlightGamesNotInCollectionButton
      }
    }
  },
  { name: 'a news article', url: '/news/xbox-sales-september-24-2026', starts: { News: { 'news:sales': sales } } },
  {
    name: 'the sales page',
    url: '/products/xbox-sales',
    starts: {
      Products: {
        'products:highlight-wishlist-items': highlightWishlistItems,
        'products:my-wishlist-only': myWishlistOnly
      }
    }
  },
  {
    name: "staff's manage walkthrough",
    url: '/staff/walkthrough/managewalkthrough.aspx?walkthroughid=4543',
    starts: { 'Staff Walkthrough': staffBatch }
  },
  {
    name: "staff's edit walkthrough page",
    url: '/staff/walkthrough/editwalkthroughpage.aspx?pageid=7876',
    starts: {
      'Staff Walkthrough': staffBatch,
      'Edit Walkthrough': {
        'staff:walkthrough:edit-walkthrough-page:theme-editor-early': themeEditorEarly,
        'staff:walkthrough:edit-walkthrough-page:improve-image-selector': improveImageSelector,
        'staff:walkthrough:edit-walkthrough-page:auto-save-notification': autoSaveNotification,
        'staff:walkthrough:edit-walkthrough-page:restart-autosave': restartAutosave,
        'staff:walkthrough:edit-walkthrough-page:tinymce': tinymce
      }
    }
  }
];

describe('what each page starts', () => {
  const open = (url: string): void =>
    setHtml('@ta-x-test-views/empty.html', { url: `https://www.trueachievements.com${url}` });

  // Runs every feature as the script does, keeping each batch it starts. Only an entry point in one really runs; `held`
  // names a batch that doesn't finish until `release`
  const run = (held?: string) => {
    const started: Batches = {};
    const { promise, resolve: release } = Promise.withResolvers<void>();
    vi.spyOn(taxLib, 'allConcurrently').mockImplementation(async (batch, tasks) => {
      expect(started, 'started twice').not.toHaveProperty([batch]);
      started[batch] = Object.fromEntries(tasks.map(({ name, task }) => [name, task]));
      await Promise.all(tasks.filter(({ task }) => entries.has(task)).map(async ({ task }) => task()));
      if (batch === held) {
        await promise;
      }
      return [];
    });
    const finished = vi.fn();
    const running = Promise.all(
      [allPages, staffWalkthrough, forum, news, products, game, gamesList, gamer].map((entry) => entry())
    ).then(finished);
    return { started, running, finished, release };
  };

  test.each(pages)('should start exactly these on $name', async ({ url, starts }) => {
    open(url);
    const { started, running } = run();
    await running;

    expect(started).toEqual({ ...everyPage, ...starts });
    expect(document.body.classList.contains(styles.staff)).toBe('Staff Walkthrough' in starts);
  });

  // So its log says a feature finished only once its work has, and its timings mean something
  test.each(pages)('should finish on $name only once each of its batches has', async ({ url, starts }) => {
    for (const batch of Object.keys({ ...everyPage, ...starts })) {
      open(url);
      const { started, running, finished, release } = run(batch);
      await vi.waitFor(() => expect(started).toHaveProperty([batch]));
      await tick();
      expect(finished, batch).not.toHaveBeenCalled();

      release();
      await running;
    }
  });

  describe.each(pages.filter(({ postsBack }) => postsBack))('$name', ({ url, starts, postsBack }) => {
    test('should leave its tasks to the page its post-back loads', async () => {
      open(url);
      vi.mocked(postsBack as () => Promise<boolean>).mockResolvedValueOnce(true);
      const { started, running } = run();
      await running;

      expect(started).toEqual(everyPage);
    });

    // A long list can still be parsing when the tasks could start
    test('should start its tasks only once the page is parsed', async () => {
      open(url);
      const finishParsing = stillParsing();
      const { started, running } = run();
      await tick();
      expect(started).toEqual(everyPage);

      finishParsing();
      await running;
      expect(started).toEqual({ ...everyPage, ...starts });
    });
  });

  test("should start staff's tasks before the page has a body, and mark the body once it has one", async () => {
    open('/staff/walkthrough/managewalkthrough.aspx?walkthroughid=4543');
    const addBody = withoutBody();
    const { started, running } = run();
    await tick();
    expect(started).toHaveProperty('Staff Walkthrough');

    addBody();
    await running;
    expect(document.body.classList).toContain(styles.staff);
  });
});
