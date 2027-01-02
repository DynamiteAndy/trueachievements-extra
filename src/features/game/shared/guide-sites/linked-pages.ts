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

// A guide site's links, and whether a game can link several of its pages
export type LinkedSite = { setting: GuideLinkSetting; multiple: boolean };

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

// Links a guide page to a game, after the site's others or in place of the one a site takes. This and unlinkPages change
// the links as they're stored now, not as the page read them: another tab may have changed them since
export const linkPage = ({ setting, multiple }: LinkedSite, game: string, url: string): void => {
  const links = getGuideLinks(setting, game);

  if (!links.includes(url)) {
    setGuideLinks(setting, game, [...(multiple ? links : []), url]);
  }
};

// Unlinks each of a game's guide pages on a site that `unlinked` picks
export const unlinkPages = (
  { setting }: Pick<LinkedSite, 'setting'>,
  game: string,
  unlinked: (link: string) => boolean
): void =>
  setGuideLinks(
    setting,
    game,
    getGuideLinks(setting, game).filter((link) => !unlinked(link))
  );

// Every guide page any game links, on any site: what's stored from a page no game links is never shown
export const linkedGuidePages = (): Set<string> =>
  new Set(Object.values(guideLinks).flatMap((site) => site.get().flatMap(([, links]) => links)));
