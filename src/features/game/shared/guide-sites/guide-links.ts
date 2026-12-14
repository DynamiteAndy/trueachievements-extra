import { stored } from '@ta-x-storage';

// The guide sites whose games can each be linked to guide pages on them, by the key each site's links are kept under
export type GuideLinkSetting =
  | 'gameAchievementsXboxAchievementsGuideUrl'
  | 'gameAchievementsPlaystationTrophiesGuideUrl'
  | 'gameAchievementsGamertagNationGuideUrl'
  | 'gameAchievementsPsnProfilesGuideUrl'
  // The sister sites' achievement pages (Related Achievements and Trophies) the user imported guides from
  | 'gameAchievementsRelatedGuideUrl';

// Each site's linked guide pages, per game, as [game, links] entries
const guideLinks = {
  gameAchievementsXboxAchievementsGuideUrl: stored<[string, string[]][]>(
    'gameAchievementsXboxAchievementsGuideUrl',
    []
  ),
  gameAchievementsPlaystationTrophiesGuideUrl: stored<[string, string[]][]>(
    'gameAchievementsPlaystationTrophiesGuideUrl',
    []
  ),
  gameAchievementsGamertagNationGuideUrl: stored<[string, string[]][]>('gameAchievementsGamertagNationGuideUrl', []),
  gameAchievementsPsnProfilesGuideUrl: stored<[string, string[]][]>('gameAchievementsPsnProfilesGuideUrl', []),
  gameAchievementsRelatedGuideUrl: stored<[string, string[]][]>('gameAchievementsRelatedGuideUrl', [])
};

// For the pages that change the links (reloadOnReturn)
export const guideLinkKeys: readonly string[] = Object.values(guideLinks).map(({ key }) => key);

// A game's linked guide pages on a guide site. A tab opened before 4.0.0 arrived can still save a game's one
// XboxAchievements address by itself, as it did, once the links have been moved to lists
export const getGuideLinks = (site: GuideLinkSetting, game: string): string[] =>
  [new Map(guideLinks[site].get()).get(game) ?? []].flat();

// Whether any game links a guide page on a site (games can share one: a collection's games, or the same game twice)
export const isGuidePageLinked = (site: GuideLinkSetting, url: string): boolean =>
  guideLinks[site].get().some(([, links]) => links.includes(url));

// Saves a game's guide pages on a site; a game with none left is forgotten
export const setGuideLinks = (site: GuideLinkSetting, game: string, links: string[]): void => {
  const games = new Map(guideLinks[site].get());

  if (links.length === 0) {
    games.delete(game);
  } else {
    games.set(game, links);
  }

  guideLinks[site].set([...games]);
};

// Every guide page any game links, on any site: what's stored from a page no game links is never shown
export const linkedGuidePages = (): Set<string> =>
  new Set(Object.values(guideLinks).flatMap((site) => site.get().flatMap(([, links]) => links)));
