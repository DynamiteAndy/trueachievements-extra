import { setting, type Setting } from './setting';

type SettingValue = boolean | string | string[] | null;

type Defaults = { [name: string]: SettingValue | Defaults };

// A default's own true or false reads as boolean, or the setting could never change
type SettingsOf<T> = {
  readonly [K in keyof T]: T[K] extends boolean
    ? Setting<boolean>
    : T[K] extends SettingValue
      ? Setting<T[K]>
      : SettingsOf<T[K]>;
};

const isDefault = (node: SettingValue | Defaults): node is SettingValue =>
  typeof node !== 'object' || node === null || Array.isArray(node);

const settingsOf = <T extends Defaults>(defaults: T, prefix = ''): SettingsOf<T> =>
  Object.fromEntries(
    Object.entries(defaults).map(([name, node]) => {
      const path = `${prefix}${name}`;
      return [name, isDefault(node) ? setting(path, node) : settingsOf(node, `${path}.`)];
    })
  ) as SettingsOf<T>;

// Every user setting with its default, as a persisted signal, shaped like src/features' folders. Each setting's storage
// key is its path here (so the build must never shorten property names), and never changes without a migration:
// settings-keys.spec.ts holds the full list
export const settings = settingsOf({
  allPages: {
    stickyHeader: {
      enabled: false,
      remainStuck: false,
      fitMenus: false
    },
    emojis: false,
    // The skin tones the emoji picker shows
    emojiSkinTones: {
      yellow: true,
      light: false,
      mediumLight: false,
      medium: false,
      mediumDark: false,
      dark: false
    },
    oneClickVideos: false,
    giveawayAutoOptIn: false,
    shoppingCart: false,
    fallbacks: {
      backgroundTab: true
    }
  },
  staff: {
    walkthrough: {
      editWalkthroughPage: {
        improvedImageSelector: false,
        autoSaveNotification: false,
        restartAutosave: false,
        leaveTableColorsEmpty: false,
        tinymceTheme: null as string | null
      },
      manageWalkthrough: {
        defaultStatus: false,
        clickableTableLinks: false,
        addMissingButtons: false,
        autoSelectFirst: false,
        defaultStatusValue: '-1'
      },
      walkthroughPage: {
        stickyPageHistory: false,
        moveButtonsToLeft: false,
        walkthroughTeamButton: false,
        highlightPageLocked: false
      },
      walkthroughPreview: {
        populateAsideContent: false
      }
    }
  },
  forum: {
    threadFilter: false,
    threadFilterKeywords: [] as string[],
    viewThread: {
      showOwnerProgress: false
    },
    myThreads: {
      overrideForumThreadFilter: false,
      threadFilter: false,
      threadFilterKeywords: [] as string[]
    }
  },
  news: {
    sales: {
      autoSortBy: false,
      autoSortByValue: ['product', 'game'],
      autoSortByOrder: 'asc',
      hideOwnedItems: false,
      hideUnobtainableItems: false,
      highlightWishlistItems: false,
      highlightBundlesContainingWishlistItems: false,
      collapsibleGroups: false
    }
  },
  products: {
    highlightWishlistItems: false,
    highlightBundlesContainingWishlistItems: false,
    myWishlistOnly: false
  },
  gamesList: {
    addHighlightGamesNotInCollectionButton: false
  },
  game: {
    achievements: {
      defaultStatus: false,
      defaultStatusValue: 'rdoAllAchievements',
      individualProgress: false,
      collapsibleGroups: false,
      leaderboardLinks: false
    },
    extraGuides: {
      showXboxAchievementGuides: false,
      showPlaystationTrophyGuides: false,
      showGamertagNationGuides: false,
      showPsnProfilesGuides: false,
      showRelatedTrueAchievementsGuides: false,
      showRelatedTrueTrophiesGuides: false,
      showRelatedTrueSteamAchievementsGuides: false
    },
    extraReviews: {
      showXboxAchievementsReviews: false,
      showPlaystationTrophiesReviews: false,
      showGamertagNationReviews: false
    },
    challenges: {
      // On: challenges use their own individual progress and leaderboard links below, not the game achievements page's
      // (effective-settings.ts)
      overrideAchievementsPageSettings: false,
      defaultStatus: false,
      defaultStatusValue: 'rdoAllChallenges',
      individualProgress: false,
      leaderboardLinks: false
    },
    clips: {
      defaultStatus: false,
      defaultRecordedByValue: '',
      defaultSavedByValue: 'Gamer',
      defaultRecordedValue: '7',
      defaultSortByValue: 'Most viewed'
    },
    dlc: {
      // On: DLC uses its own default status (and which), individual progress, collapsible groups and leaderboard links
      // below, not the game achievements page's (effective-settings.ts)
      overrideAchievementsPageSettings: false,
      defaultStatus: false,
      defaultStatusValue: 'rdoAllAchievements',
      individualProgress: false,
      collapsibleGroups: false,
      leaderboardLinks: false
    },
    forum: {
      overrideForumThreadFilter: false,
      threadFilter: false,
      threadFilterKeywords: [] as string[],
      defaultThread: false,
      defaultThreadValue: 'all'
    },
    price: {
      trailerFallback: true
    },
    walkthrough: {
      hoverableParagraphs: false
    }
  },
  gamer: {
    achievements: {
      addGroupByGameButton: false
    },
    gameCollection: {
      removeGames: false
    }
  }
});

type SettingsTree = { [name: string]: Setting | SettingsTree };

const isSetting = (node: Setting | SettingsTree): node is Setting => 'key' in node && 'defaultValue' in node;

// Every setting with its dotted path (e.g. 'news.sales.autoSortBy'), in the tree's order
export const settingsList = (tree: SettingsTree = settings): { path: string; setting: Setting }[] =>
  Object.values(tree).flatMap((node) => (isSetting(node) ? [{ path: node.key, setting: node }] : settingsList(node)));
