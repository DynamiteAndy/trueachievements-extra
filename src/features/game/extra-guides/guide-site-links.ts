import { GamesRegex } from '@ta-x-site';

import { getGuideLinks, setGuideLinks, type GuideLink } from '../shared';

import { getImportedGuides } from './imported-guides';

import type { GuideSite } from './guide-sites';
import type { ImportedGuide } from './imported-guide';

// The game's link in the page's header (an achievement, the achievements or a DLC page)
export const gameLink = '.game h2 a';

// The game's name in its link's address, e.g. Metal-Gear-Solid-HD-Collection; '' for a link outside /game/, or no link
export const getGameName = (): string => {
  const link = document.querySelector<HTMLAnchorElement>(gameLink);
  return link ? GamesRegex.Extract.gameName(link.href) : '';
};

// A linked guide page and its imported guides (null: not imported, or unread)
export type LinkedPage = { url: string; guides: ImportedGuide[] | null };

const toGuideLinks = (read: LinkedPage[]): GuideLink[] =>
  read.map(({ url, guides }) => ({ url, guides: guides?.length ?? null, importing: false }));

// Changes the game's guide pages linked on a site, as they're stored now rather than as this page read them: another tab
// may have changed them since. Nothing without a game name, or they'd be kept under ''
const changeGuideLinks = (site: GuideSite, changed: (links: string[]) => string[]): void => {
  const game = getGameName();

  if (game !== '') {
    setGuideLinks(site.setting, game, changed(getGuideLinks(site.setting, game)));
  }
};

// Links a guide page, after the site's others or in place of the one a site takes
export const linkGuidePage = (site: GuideSite, url: string): void =>
  changeGuideLinks(site, (links) => (links.includes(url) ? links : [...(site.multiple ? links : []), url]));

export const unlinkGuidePage = (site: GuideSite, url: string): void =>
  changeGuideLinks(site, (links) => links.filter((link) => link !== url));

// A site's linked pages, each with its imported guides, read again when its links or their imports change. A page that
// can't be read (an IndexedDB error) has none, as if not imported, so the section still shows
export const readPages = (links: GuideLink[]): Promise<LinkedPage[]> =>
  Promise.all(links.map(async ({ url }) => ({ url, guides: await getImportedGuides(url).catch(() => null) })));

// A site's linked guide pages, with their guides, loaded before its tab shows (at page load, or when it's turned on), so
// the tab, the achievement's solutions and the guide counts show complete. None without a game name
export type LoadedGuideSite = { links: GuideLink[]; pages: LinkedPage[] };

export const loadGuideSite = async (site: GuideSite): Promise<LoadedGuideSite> => {
  const game = getGameName();
  const linked = game === '' ? [] : getGuideLinks(site.setting, game);
  const pages = await readPages(linked.map((url) => ({ url, guides: null, importing: false })));

  return { links: toGuideLinks(pages), pages };
};
