import { settingsList } from '@ta-x-storage';
import {
  changeSetting,
  find,
  getSettings,
  mountInPage,
  required,
  setEveryToggle,
  setHtml,
  setSettings
} from '@ta-x-test';
import { SettingsStyles } from '@ta-x-ui';

import { settingsAppliedOnReload, settingsTabs } from './settings-tabs';

// Every settings panel (each area's <Area>Settings), checked here in place of a spec each: a new setting adds its row
// to `menu`, plus one to the tables below if a toggle hides it, it has text under it or it's a dropdown

const skinTones = ['yellow', 'light', 'mediumLight', 'medium', 'mediumDark', 'dark'].map(
  (tone) => `allPages.emojiSkinTones.${tone}`
);

// Each tab as the menu shows it with every setting on: each group's title ('' for the rows outside one) and the
// settings its rows save to, in order
const menu: Record<string, Record<string, string[]>> = {
  general: {
    '': [
      'allPages.stickyHeader.enabled',
      'allPages.stickyHeader.remainStuck',
      'allPages.stickyHeader.fitMenus',
      'allPages.emojis',
      ...skinTones,
      'allPages.oneClickVideos',
      'allPages.giveawayAutoOptIn',
      'allPages.shoppingCart'
    ],
    Fallbacks: ['allPages.fallbacks.backgroundTab']
  },
  forums: {
    '': ['forum.threadFilter', 'forum.threadFilterKeywords'],
    'My Threads': [
      'forum.myThreads.overrideForumThreadFilter',
      'forum.myThreads.threadFilter',
      'forum.myThreads.threadFilterKeywords'
    ],
    'Walkthrough Threads': ['forum.viewThread.showOwnerProgress']
  },
  gamer: {
    Achievements: ['gamer.achievements.addGroupByGameButton'],
    'Game Collection': ['gamer.gameCollection.removeGames']
  },
  games: {
    '': ['gamesList.addHighlightGamesNotInCollectionButton'],
    Achievements: [
      'game.achievements.individualProgress',
      'game.achievements.collapsibleGroups',
      'game.achievements.leaderboardLinks',
      'game.achievements.defaultStatus',
      'game.achievements.defaultStatusValue'
    ],
    Challenges: [
      'game.challenges.overrideAchievementsPageSettings',
      'game.challenges.individualProgress',
      'game.challenges.leaderboardLinks',
      'game.challenges.defaultStatus',
      'game.challenges.defaultStatusValue'
    ],
    Forums: [
      'game.forum.overrideForumThreadFilter',
      'game.forum.threadFilter',
      'game.forum.threadFilterKeywords',
      'game.forum.defaultThread',
      'game.forum.defaultThreadValue'
    ],
    Clips: [
      'game.clips.defaultStatus',
      'game.clips.defaultRecordedByValue',
      'game.clips.defaultSavedByValue',
      'game.clips.defaultRecordedValue',
      'game.clips.defaultSortByValue'
    ],
    Walkthrough: ['game.walkthrough.hoverableParagraphs'],
    DLC: [
      'game.dlc.overrideAchievementsPageSettings',
      'game.dlc.individualProgress',
      'game.dlc.collapsibleGroups',
      'game.dlc.leaderboardLinks',
      'game.dlc.defaultStatus',
      'game.dlc.defaultStatusValue'
    ],
    Price: ['game.price.trailerFallback'],
    // In the guides' own tabs' order: each platform's sister site, then its guide sites
    'Extra Guides': [
      'game.extraGuides.showRelatedTrueAchievementsGuides',
      'game.extraGuides.showXboxAchievementGuides',
      'game.extraGuides.showGamertagNationGuides',
      'game.extraGuides.showRelatedTrueTrophiesGuides',
      'game.extraGuides.showPlaystationTrophyGuides',
      'game.extraGuides.showPsnProfilesGuides',
      'game.extraGuides.showRelatedTrueSteamAchievementsGuides'
    ],
    'Extra Reviews': [
      'game.extraReviews.showXboxAchievementsReviews',
      'game.extraReviews.showPlaystationTrophiesReviews',
      'game.extraReviews.showGamertagNationReviews'
    ]
  },
  news: {
    Sales: [
      'news.sales.autoSortBy',
      'news.sales.autoSortByValue',
      'news.sales.autoSortByOrder',
      'news.sales.hideOwnedItems',
      'news.sales.hideUnobtainableItems',
      'news.sales.highlightWishlistItems',
      'news.sales.highlightBundlesContainingWishlistItems',
      'news.sales.collapsibleGroups'
    ]
  },
  products: {
    '': [
      'products.highlightWishlistItems',
      'products.highlightBundlesContainingWishlistItems',
      'products.myWishlistOnly'
    ]
  },
  staff: {
    'Edit Walkthrough': [
      'staff.walkthrough.editWalkthroughPage.improvedImageSelector',
      'staff.walkthrough.editWalkthroughPage.autoSaveNotification',
      'staff.walkthrough.editWalkthroughPage.restartAutosave',
      'staff.walkthrough.editWalkthroughPage.leaveTableColorsEmpty'
    ],
    'Manage Walkthrough': [
      'staff.walkthrough.manageWalkthrough.clickableTableLinks',
      'staff.walkthrough.manageWalkthrough.addMissingButtons',
      'staff.walkthrough.manageWalkthrough.autoSelectFirst',
      'staff.walkthrough.manageWalkthrough.defaultStatus',
      'staff.walkthrough.manageWalkthrough.defaultStatusValue'
    ],
    'Walkthrough Page': [
      'staff.walkthrough.walkthroughPage.stickyPageHistory',
      'staff.walkthrough.walkthroughPage.moveButtonsToLeft',
      'staff.walkthrough.walkthroughPage.walkthroughTeamButton',
      'staff.walkthrough.walkthroughPage.highlightPageLocked'
    ],
    'Walkthrough Preview': ['staff.walkthrough.walkthroughPreview.populateAsideContent']
  }
};

// The settings whose rows go while a toggle is off, by that toggle; every other setting hides nothing
const hiddenWhileOff: Record<string, string[]> = {
  'allPages.stickyHeader.enabled': ['allPages.stickyHeader.remainStuck', 'allPages.stickyHeader.fitMenus'],
  'allPages.emojis': skinTones,
  'forum.threadFilter': ['forum.threadFilterKeywords'],
  'forum.myThreads.overrideForumThreadFilter': ['forum.myThreads.threadFilter', 'forum.myThreads.threadFilterKeywords'],
  'forum.myThreads.threadFilter': ['forum.myThreads.threadFilterKeywords'],
  'game.achievements.defaultStatus': ['game.achievements.defaultStatusValue'],
  'game.challenges.overrideAchievementsPageSettings': [
    'game.challenges.individualProgress',
    'game.challenges.leaderboardLinks'
  ],
  'game.challenges.defaultStatus': ['game.challenges.defaultStatusValue'],
  'game.forum.overrideForumThreadFilter': ['game.forum.threadFilter', 'game.forum.threadFilterKeywords'],
  'game.forum.threadFilter': ['game.forum.threadFilterKeywords'],
  'game.forum.defaultThread': ['game.forum.defaultThreadValue'],
  'game.clips.defaultStatus': [
    'game.clips.defaultRecordedByValue',
    'game.clips.defaultSavedByValue',
    'game.clips.defaultRecordedValue',
    'game.clips.defaultSortByValue'
  ],
  'game.dlc.overrideAchievementsPageSettings': [
    'game.dlc.individualProgress',
    'game.dlc.collapsibleGroups',
    'game.dlc.leaderboardLinks',
    'game.dlc.defaultStatus',
    'game.dlc.defaultStatusValue'
  ],
  'game.dlc.defaultStatus': ['game.dlc.defaultStatusValue'],
  'news.sales.autoSortBy': ['news.sales.autoSortByValue', 'news.sales.autoSortByOrder'],
  'news.sales.highlightWishlistItems': ['news.sales.highlightBundlesContainingWishlistItems'],
  'products.highlightWishlistItems': ['products.highlightBundlesContainingWishlistItems'],
  'staff.walkthrough.manageWalkthrough.defaultStatus': ['staff.walkthrough.manageWalkthrough.defaultStatusValue']
};

// The text under the rows that have some, by their setting, in the menu's order
const textWhileOff: Record<string, string> = {
  'forum.myThreads.overrideForumThreadFilter': 'Some settings will be inherited from the Forums tab.',
  'game.challenges.overrideAchievementsPageSettings': 'Some settings will be inherited from Achievements.',
  'game.forum.overrideForumThreadFilter': 'Some settings will be inherited from the Forums tab.',
  'game.dlc.overrideAchievementsPageSettings': 'Some settings will be inherited from Achievements.'
};
const textWhileOn: Record<string, string> = {
  'allPages.stickyHeader.enabled':
    'This feature may cause some sticky elements to look buggy. Let me know what you spot!',
  'allPages.stickyHeader.fitMenus': "Adds columns to the header's menus when they're too tall for the window.",
  'gamer.gameCollection.removeGames':
    "In your game collection's Multi game view, Edit values gets Remove from collection for the selected games you haven't started.",
  'game.clips.defaultStatus': "Arriving at a game's clips page reloads it once, to apply these defaults.",
  'game.walkthrough.hoverableParagraphs':
    'Hover over a paragraph to highlight your current progress in the walkthrough.',
  'staff.walkthrough.manageWalkthrough.autoSelectFirst': 'This feature runs after the default status has been set.',
  'staff.walkthrough.walkthroughPreview.populateAsideContent':
    'This feature supports "In progress", "Ready for review", "Ready for publish" and "Published" walkthroughs (a published one shows its thanks and achievements from its public page, updated every 4 hours), let me know if you want it to support others!'
};

// A setting's control: ta-x-forum-my-threads-thread-filter for forum.myThreads.threadFilter
const idOf = (path: string): string => `ta-x-${path.replaceAll('.', '-').replaceAll(/[A-Z]/g, '-$&').toLowerCase()}`;

const EveryTab = () => settingsTabs.map(({ id, Settings }) => <Settings key={id} />);

const optionsOf = (path: string, root: ParentNode): string[][] =>
  [...find<HTMLSelectElement>(`#${idOf(path)}`, root).options].map(({ value, text }) => [value, text]);

describe('settings-tabs', () => {
  test.each(settingsTabs)(
    "should show the $label tab's groups and rows in order, each row saving to its own setting",
    ({ id, Settings }) => {
      setEveryToggle(true);
      const rows = getSettings(<Settings />);
      const { container } = mountInPage(<Settings />);
      // The title above the row's group, whose rows the site's own class lays out as settings
      const groupOf = (control: string): string =>
        find(`#${control}`, container).closest('.ta-x-accordion-content.t-settings')?.previousElementSibling
          ?.textContent ?? '';

      expect(rows.map(([control, path]) => [groupOf(control), control, path])).toEqual(
        Object.entries(menu[id]).flatMap(([group, paths]) => paths.map((path) => [group, idOf(path), path]))
      );
    }
  );

  test('should hide only the rows that depend on a toggle while it is off', () => {
    setEveryToggle(true);
    const { container } = mountInPage(<EveryTab />);
    const shown = Object.values(menu).flatMap((groups) => Object.values(groups).flat());
    const hidden = settingsList()
      .filter(({ setting }) => setting.value === true)
      .map(({ path }): [string, string[]] => {
        setSettings({ [path]: false });
        const gone = shown.filter((each) => !container.querySelector(`#${idOf(each)}`));
        setSettings({ [path]: true });
        return [path, gone];
      });

    expect(Object.fromEntries(hidden.filter(([, gone]) => gone.length > 0))).toEqual(hiddenWhileOff);
  });

  test.each([
    { path: 'game.clips.defaultRecordedByValue', view: 'game-videos/filters', filter: '#ddlRecordedBy' },
    { path: 'game.clips.defaultSavedByValue', view: 'game-videos/filters', filter: '#ddlSavedBy' },
    { path: 'game.clips.defaultRecordedValue', view: 'game-videos/filters', filter: '#ddlUploaded' },
    { path: 'game.clips.defaultSortByValue', view: 'game-videos/filters', filter: '#ddlOrder' },
    {
      path: 'staff.walkthrough.manageWalkthrough.defaultStatusValue',
      view: 'staff-manage-walkthrough/no-walkthrough-selected',
      filter: '#ddlStatusFilter'
    }
  ])("should offer exactly the options of the site's own filter for $path", ({ path, view, filter }) => {
    setHtml(`@ta-x-test-views/${view}.html`);
    // The setting stores the site's "Anyone" (an option without a value) as ''
    const theirs = [...find<HTMLSelectElement>(filter).options].map((option) => [
      option.getAttribute('value') ?? '',
      option.text
    ]);
    setEveryToggle(true);

    expect(theirs.length).toBeGreaterThan(1);
    expect(optionsOf(path, mountInPage(<EveryTab />).container)).toEqual(theirs);
  });

  test.each([
    {
      name: "the site's status radios for a game's achievements and DLC",
      paths: ['game.achievements.defaultStatusValue', 'game.dlc.defaultStatusValue'],
      expected: [
        ['rdoAllAchievements', 'All'],
        ['rdoWonAchievements', 'Won'],
        ['rdoNotWonAchievements', 'Not Won']
      ]
    },
    {
      name: "the site's status radios for its challenges",
      paths: ['game.challenges.defaultStatusValue'],
      expected: [
        ['rdoAllChallenges', 'All'],
        ['rdoWonChallenges', 'Won'],
        ['rdoNotWonChallenges', 'Not Won']
      ]
    },
    {
      name: "its forum's tabs",
      paths: ['game.forum.defaultThreadValue'],
      expected: [
        ['all', 'All Threads'],
        ['community', 'Community Threads'],
        ['gameinfo', 'Game Info Threads']
      ]
    }
  ])('should offer $name', ({ paths, expected }) => {
    setEveryToggle(true);
    const { container } = mountInPage(<EveryTab />);

    expect(paths.map((path) => optionsOf(path, container))).toEqual(paths.map(() => expected));
  });

  // The rows a forum's and a game's thread filters share (ThreadFilterSettings), which name themselves
  test.each([
    { path: 'forum.myThreads.overrideForumThreadFilter', label: 'Override Forum Settings' },
    { path: 'forum.myThreads.threadFilter', label: 'Hide Threads By Keyword' },
    { path: 'forum.myThreads.threadFilterKeywords', label: 'Keywords' }
  ])('should label $path "$label"', ({ path, label }) => {
    setEveryToggle(true);
    const { container } = mountInPage(<EveryTab />);
    const row = required(find(`#${idOf(path)}`, container).closest('.t-settings > *'));

    expect(find('label', row).textContent.trim()).toBe(label);
  });

  test.each([
    { state: 'off', on: false, expected: textWhileOff },
    { state: 'on', on: true, expected: textWhileOn }
  ])('should say what a row leaves out or does under it, with every toggle $state', ({ on, expected }) => {
    setEveryToggle(on);
    const { container } = mountInPage(<EveryTab />);
    const texts = [...container.querySelectorAll(`.${SettingsStyles.checkbox} p`)];

    expect(
      texts.map((text) => [text.closest(`.${SettingsStyles.checkbox}`)?.querySelector('input')?.id, text.textContent])
    ).toEqual(Object.entries(expected).map(([path, text]) => [idOf(path), text]));
  });

  test('should warn under Sort by only while it sorts by a column that does not sort on every sale table', () => {
    setSettings({ 'news.sales.autoSortBy': true });
    const { container } = mountInPage(<EveryTab />);
    const select = find<HTMLSelectElement>(`#${idOf('news.sales.autoSortByValue')}`, container);
    const warnings = [...select.options].map(({ value, text }) => {
      changeSetting(select, value);
      return [text, container.querySelector(`.${SettingsStyles.selectHelperText}`)?.textContent ?? ''];
    });
    const warning = 'This option may not work on some tables. Let me know what you spot!';

    expect(warnings).toEqual([
      ['Product', ''],
      ['Sale Price', ''],
      ['Discount', ''],
      ['Completion Time', warning],
      ['TA Ratio', warning]
    ]);
  });

  // Once at the top of the group rather than under each site, and whatever is on, so turning one on moves nothing
  test.each([
    { state: 'off', on: false },
    { state: 'on', on: true }
  ])('should say at the top how guides and reviews are read, with every toggle $state', ({ on }) => {
    setEveryToggle(on);
    const { container } = mountInPage(<EveryTab />);
    const notes = [...container.querySelectorAll(`.${SettingsStyles.settingsNote}`)].map((note) => {
      const group = required(note.parentElement);
      return [group.previousElementSibling?.textContent, note === group.firstElementChild, note.textContent];
    });

    expect(notes).toEqual([
      ['Extra Guides', true, 'Guides are read from the page you link, in a background tab that closes itself.'],
      ['Extra Reviews', true, "Reviews are read from the game's review page, in a background tab that closes itself."]
    ]);
  });

  // One left off the list says nothing when it changes, though it does nothing until the page is reloaded
  test('the settings menu asks for a reload for the settings that need one', () => {
    expect(settingsAppliedOnReload.map(({ key }) => key)).toEqual([
      'allPages.fallbacks.backgroundTab',
      'staff.walkthrough.manageWalkthrough.defaultStatus',
      'staff.walkthrough.manageWalkthrough.defaultStatusValue',
      'staff.walkthrough.manageWalkthrough.autoSelectFirst'
    ]);
  });
});
