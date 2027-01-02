import { migrations, runMigrations, storageVersionKey, type Migration } from './migrations';
import { setting } from './setting';
import { settingsList } from './settings-tree';

// Every key a release before 4.0.0 stored something under, but the guide links', written out here so a mistyped one in
// the migration fails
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
const guideLinks = 'gameAchievementsXboxAchievementsGuideUrl';

// Every stored value, by key
const storage = (): Record<string, unknown> =>
  Object.fromEntries(
    GM_listValues()
      .toSorted()
      .map((key) => [key, GM_getValue(key)])
  );

describe('storage/migrations', () => {
  test('are numbered in order, each with a note', () => {
    const versions = migrations.map(({ version }) => version);

    expect(versions).toEqual([...new Set(versions)].toSorted((a, b) => a - b));
    migrations.forEach(({ note }) => expect(note.length).toBeGreaterThan(0));
  });

  describe('runMigrations', () => {
    const recording = (runs: number[], versions: number[]): Migration[] =>
      versions.map((version) => ({ version, note: `${version}`, run: () => runs.push(version) }));

    test('runs every migration, in order, the first time, and records the last', () => {
      const runs: number[] = [];

      runMigrations(recording(runs, [1, 2, 3]));

      expect(runs).toEqual([1, 2, 3]);
      expect(GM_getValue(storageVersionKey)).toBe(3);
    });

    test('runs only the migrations above the recorded version', () => {
      const runs: number[] = [];
      GM_setValue(storageVersionKey, 2);

      runMigrations(recording(runs, [1, 2, 3, 4]));

      expect(runs).toEqual([3, 4]);
      expect(GM_getValue(storageVersionKey)).toBe(4);
    });

    test('stops at a migration that throws, keeping the version before it, so it runs again next time', () => {
      const runs: number[] = [];
      const list = recording(runs, [1, 2, 3]);
      const second = list[1];
      second.run = () => {
        throw new Error('migration 2 failed');
      };

      expect(() => runMigrations(list)).toThrow('migration 2 failed');

      expect(runs).toEqual([1]);
      expect(GM_getValue(storageVersionKey)).toBe(1);
    });

    // Written straight to localStorage (the mock's Tampermonkey storage), as the settings aren't told of it
    const renamingInto = (key: string): Migration => ({
      version: 1,
      note: 'rename',
      run: () => localStorage.setItem(key, JSON.stringify('moved'))
    });

    test('has the settings read storage again once a migration ran, as they read it before', () => {
      const renamed = setting('ta-x-spec-migrated-setting', 'default');

      runMigrations([renamingInto(renamed.key)]);

      expect(renamed.peek()).toBe('moved');
    });

    test('leaves the settings as they are when no migration ran', () => {
      const kept = setting('ta-x-spec-migrated-setting', 'default');
      GM_setValue(storageVersionKey, 1);

      runMigrations([renamingInto(kept.key)]);

      expect(kept.peek()).toBe('default');
    });
  });

  describe('7: 4.0.0 starts afresh, keeping only the linked guides', () => {
    const [startAfresh] = migrations;

    test('deletes everything stored before 4.0.0, and nothing 4.0.0 stores', () => {
      keysBeforeV4.forEach((key) => GM_setValue(key, 'old'));
      settingsList().forEach(({ setting: { key } }) => GM_setValue(key, 'new'));

      startAfresh.run();

      expect(storage()).toEqual(Object.fromEntries(settingsList().map(({ setting: { key } }) => [key, 'new'])));
    });

    test.each([
      { typed: 'https://www.xboxachievements.com/game/mass-effect/guide/', kept: 'mass-effect/guide/' },
      { typed: 'http://xboxachievements.com/Game/Mass-Effect/Guide?page=2#top', kept: 'mass-effect/guide/' }
    ])("keeps a game's linked guide, $typed, in the form links are kept in now", ({ typed, kept }) => {
      GM_setValue(guideLinks, JSON.stringify([['Mass-Effect', typed]]));

      startAfresh.run();

      expect(JSON.parse(GM_getValue(guideLinks, '') as string)).toEqual([
        ['Mass-Effect', [`https://www.xboxachievements.com/game/${kept}`]]
      ]);
    });

    test('leaves a game linked since, as a list, as it is', () => {
      const since: [string, string[]] = ['Gears-of-War', ['https://www.xboxachievements.com/game/gears-of-war/guide/']];
      GM_setValue(guideLinks, JSON.stringify([['Mass-Effect', 'not a link'], since]));

      startAfresh.run();

      expect(JSON.parse(GM_getValue(guideLinks, '') as string)).toEqual([['Mass-Effect', ['not a link']], since]);
    });

    // Tabs starting together can each run it, the second after a new link was saved in the first
    test('changes nothing when run again', () => {
      GM_setValue('stickyHeader-enabled', true);
      GM_setValue(guideLinks, JSON.stringify([['Mass-Effect', 'not a link']]));

      startAfresh.run();
      const once = storage();
      startAfresh.run();

      expect(once).toEqual({ [guideLinks]: JSON.stringify([['Mass-Effect', ['not a link']]]) });
      expect(storage()).toEqual(once);
    });
  });

  describe("8: the challenges page's override renamed", () => {
    const [, renameOverride] = migrations;
    const before = 'game.challenges.overrideAchievementsIndividualProgress';
    const after = 'game.challenges.overrideAchievementsPageSettings';

    // Tabs starting together can each run it, the second after the setting was changed in the first
    test('moves what was chosen to the new key, and changes nothing when run again', () => {
      GM_setValue(before, true);

      renameOverride.run();
      expect(storage()).toEqual({ [after]: true });

      GM_setValue(after, false);
      renameOverride.run();
      expect(storage()).toEqual({ [after]: false });
    });

    test('stores nothing when it was never changed', () => {
      renameOverride.run();

      expect(storage()).toEqual({});
    });
  });
});
