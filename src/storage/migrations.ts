// Changes to what the script keeps in Tampermonkey storage, in order. `ta-x:storage-version` holds the version of the
// last one run, and at start-up every migration above it runs, bumping it after each. A migration that throws stops the
// list without bumping, so it runs again on the next page.
//
// Every migration must be safe to run twice: tabs starting together can each read the old version and run it, so a
// second run must leave storage as the first left it (migrations.spec.ts runs each twice over its old storage).
//
// - Removing a setting or stored value: delete its code, and add a migration deleting its key.
// - Renaming a key: a migration copying the value to the new key while the old key is still there, then deleting the
//   old one (copied unconditionally, a second run would write nothing over the moved value).
// - Changing a stored format: a migration converting only what's still in the old format, so reading needn't cope with
//   it.
//
// A migration describes storage as it was when it was written, so it names its keys as literals rather than
// importing today's names. Every key still in use is declared in stored-values.spec.ts. The dev and release scripts
// each have their own storage, so each runs the list once.

import { reloadSettings } from './setting';
import { readEntries } from './stored-json';

export const storageVersionKey = 'ta-x:storage-version';

// Every key 3.1.2 and earlier kept anything under, but the guide links' (every release's, from 1.5.1 on)
const keysBeforeV4 = [
  'addGroupByGameButton-enabled',
  'addHighlightGamesNotInCollectionButton-enabled',
  'addMissingButtons',
  'autoSaveNotification',
  'autoSelectFirst',
  'autoSortBy',
  'autoSortByOrder',
  'autoSortByValue',
  'clickableTableLinks',
  'emojis-enabled',
  'forumImprovements-enabled',
  'forumImprovementsThreadFilter',
  'forumImprovementsThreadFilterKeywords',
  'gameAchievementsDefaultStatus',
  'gameAchievementsDefaultStatusPathName',
  'gameAchievementsDefaultStatusValue',
  'gameAchievementsIndividualProgress',
  'gameAchievementsShowXboxAchievementGuides',
  'gameChallengesDefaultStatus',
  'gameChallengesDefaultStatusPathName',
  'gameChallengesDefaultStatusValue',
  'gameChallengesIndividualProgress',
  'gameChallengesOverride',
  'gameClipsDefaultRecordedByValue',
  'gameClipsDefaultRecordedValue',
  'gameClipsDefaultSavedByValue',
  'gameClipsDefaultSortByValue',
  'gameClipsDefaultStatus',
  'gameClipsDefaultStatusSelectors',
  'gameDLCDefaultStatus',
  'gameDLCDefaultStatusPathName',
  'gameDLCDefaultStatusValue',
  'gameDLCIndividualProgress',
  'gameDLCOverride',
  'gameForumsDefaultThread',
  'gameForumsDefaultThreadPathName',
  'gameForumsDefaultThreadValue',
  'gameForumsForumOverride',
  'gameForumsThreadFilter',
  'gameForumsThreadFilterKeywords',
  'gamerImprovements-enabled',
  'gamesImprovements-enabled',
  'highlightPageLocked',
  'improvedImageSelector',
  'manageWalkthroughDefaultStatus',
  'manageWalkthroughDefaultStatusValue',
  'memoized',
  'moveButtonsToLeft',
  'myThreadsForumOverride',
  'myThreadsThreadFilter',
  'myThreadsThreadFilterKeywords',
  'newsImprovements-enabled',
  'populateAsideContent',
  'previewWalkthroughId',
  'showOwnerProgress',
  'staffWalkthroughImprovements-enabled',
  'stickyHeader-enabled',
  'stickyHeader-remainStuck',
  'stickyPageHistory',
  'threadFilterKeywords',
  'tinymceTheme',
  'trueachievements-extra-memoized',
  'trueachievements-extra-recentWinners-baseGameOnly',
  'trueachievements-extra-recentWinners-enabled',
  'trueachievements-extra-recentWinners-onlineUnlocksOnly',
  'trueachievements-extra-staffWalkthroughImprovements-clickableTableLinks',
  'trueachievements-extra-staffWalkthroughImprovements-editPageLeft',
  'trueachievements-extra-staffWalkthroughImprovements-enabled',
  'trueachievements-extra-staffWalkthroughImprovements-improvedImageSelector',
  'trueachievements-extra-staffWalkthroughImprovements-manageWalkthroughDefaultStatus',
  'trueachievements-extra-staffWalkthroughImprovements-manageWalkthroughDefaultStatusValue',
  'trueachievements-extra-staffWalkthroughImprovements-stickyPageHistory',
  'trueachievements-extra-staffWalkthroughImprovements-tinymceTheme',
  'trueachievements-extra-staffWalkthroughImprovements-walkthroughTeamButton',
  'trueachievements-extra-stickyHeader-enabled',
  'walkthroughOwnerProgressUrl',
  'walkthroughTeamButton'
];

// A guide link in the form 4.0.0 keeps it in: https://www., lower case, no query, ending in a slash. One that isn't an
// address is kept as it was
const tidyGuideLink = (link: string): string => {
  if (!URL.canParse(link)) {
    return link;
  }

  const { hostname, pathname } = new URL(link);
  const host = hostname.split('.').length === 2 ? `www.${hostname}` : hostname;

  return `https://${host}${pathname.toLowerCase().replace(/\/?$/, '/')}`;
};

export interface Migration {
  version: number;
  note: string;
  run: () => void;
}

export const migrations: Migration[] = [
  {
    version: 7,
    note: "4.0.0 starts afresh: every older setting goes, and only each game's linked XboxAchievements guide is kept",
    run: () => {
      keysBeforeV4.forEach((key) => GM_deleteValue(key));

      // One address per game before 4.0.0, a list since: a game already moved, or linked since, stays as it is
      const guideLinks = 'gameAchievementsXboxAchievementsGuideUrl';
      const games = readEntries(guideLinks, GM_getValue(guideLinks, ''));

      if (games?.some(([, link]) => typeof link === 'string')) {
        GM_setValue(
          guideLinks,
          JSON.stringify(games.map(([game, link]) => [game, typeof link === 'string' ? [tidyGuideLink(link)] : link]))
        );
      }
    }
  },
  {
    version: 8,
    note: "The challenges page's override covers its leaderboard links too, so it's named as the DLC page's is",
    run: () => {
      const renamed = 'game.challenges.overrideAchievementsIndividualProgress';

      if (GM_listValues().includes(renamed)) {
        GM_setValue('game.challenges.overrideAchievementsPageSettings', GM_getValue(renamed));
        GM_deleteValue(renamed);
      }
    }
  }
];

// Runs each migration not run yet, in order. The settings have read storage by then (the settings tree is built on
// import), so once any ran they read it again, a renamed or converted setting's key included
export const runMigrations = (list: Migration[] = migrations): void => {
  const done = GM_getValue(storageVersionKey, 0) as number;
  let ran = false;

  try {
    list
      .filter(({ version }) => version > done)
      .forEach(({ version, run }) => {
        ran = true;
        run();
        GM_setValue(storageVersionKey, version);
      });
  } finally {
    if (ran) {
      reloadSettings();
    }
  }
};
