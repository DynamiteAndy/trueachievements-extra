import { toInt } from '@ta-x-lib';
import { waitForElement, whenParsed } from '@ta-x-page';
import { AchievementsRegex, GamesRegex } from '@ta-x-site';

import { getGuideLinks, setGuideLinks, type GuideLink } from '../shared';

import { hasContent, matchGuide, type GuideAchievement, type GuideMatch, type SharedTitles } from './guide-matching';
import { getImportedGuides } from './imported-guides';
import { picksFor, type PickedGuides } from './picked-guides';

import type { GuideSite } from './guide-sites';
import type { ImportedGuide } from './imported-guide';

// The guide for the achievement, and the linked guide page it came from
export type ShownGuide = { url: string; guide: ImportedGuide };

// The game's link in the page's header (an achievement, the achievements or a DLC page)
export const gameLink = '.game h2 a';

// The game's name in its link's address, e.g. Metal-Gear-Solid-HD-Collection; '' for a link outside /game/, or no link
export const getGameName = (): string => {
  const link = document.querySelector<HTMLAnchorElement>(gameLink);
  return link ? GamesRegex.Extract.gameName(link.href) : '';
};

// A linked guide page and its imported guides (null: not imported, or unread)
export type LinkedPage = { url: string; guides: ImportedGuide[] | null };

// The game's guide pages linked on a site, each with its imported guides read once (none without a game name). Unread
// (an IndexedDB error) reads as not imported, so the section still shows
const readLinkedGuides = async (site: GuideSite): Promise<LinkedPage[]> => {
  const game = getGameName();

  if (game === '') {
    return [];
  }

  return Promise.all(
    getGuideLinks(site.setting, game).map(async (url) => ({
      url,
      guides: await getImportedGuides(url).catch(() => null)
    }))
  );
};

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

// An element's text as one line, as written (the site hides a secret achievement's title, which innerText would miss)
const oneLine = (element: Element | null): string => element?.textContent.replace(/\s+/g, ' ').trim() ?? '';

// On an achievement page, the achievement (what imported guides are matched to); null on other pages. Read also when
// the site hides the achievement from the viewer (`data-secret`, its title under a "SECRET" overlay), so its guide still
// shows
export const getAchievement = async (): Promise<GuideAchievement | null> => {
  if (!AchievementsRegex.Test.achievementUrl()) {
    return null;
  }

  // Read once the page is parsed: the script starts before it is, and finds the title's element before its text. Its
  // text as written, not as shown (innerText): the site hides the title while the page loads, when innerText is empty
  // (oneLine)
  const title = await waitForElement<HTMLSpanElement>('.ach-panel .title');
  await whenParsed();

  const panel = title?.closest('.ach-panel');
  return (panel && rowAchievement(panel)) ?? null;
};

// An achievement's row on the achievements and DLC pages, or the achievement page's panel, as guides are matched to it:
// its id from its title's link (a row) or its own (the panel, ap34853), and its description after its title, whose
// data-bf the site shows its gamerscore from ("50 - ")
export const rowAchievement = (row: Element): GuideAchievement | undefined => {
  const title = row.querySelector(':scope > .title');
  const id =
    title instanceof HTMLAnchorElement ? /^\/a(\d+)\//.exec(title.pathname)?.[1] : /^ap(\d+)$/.exec(row.id)?.[1];
  const text = oneLine(title);
  const description = row.querySelector(':scope > p');
  const gamerscore = toInt(description?.getAttribute('data-bf')) ?? undefined;

  return id && text ? { id, title: text, description: oneLine(description), gamerscore } : undefined;
};

// What a linked page has for the achievement
export type PageMatch = { url: string; match: GuideMatch };

// What each linked page has for the achievement, with the user's picks and the game's shared titles
export const matchPages = (
  pages: LinkedPage[],
  achievement: GuideAchievement,
  picks: PickedGuides,
  sharedTitles: SharedTitles
): PageMatch[] =>
  pages.map(({ url, guides }) => ({
    url,
    match: matchGuide(guides, achievement, picksFor(picks, url, achievement.title), sharedTitles)
  }));

// The guides to show for the achievement, in the links' order, each page's with those linking the same achievement
// after it: a site can link several guides to it (PSNProfiles, each on its own page; Gamertag Nation, each member's on
// one page), which show one at a time
export const shownGuides = (matches: PageMatch[]): ShownGuide[] =>
  matches.flatMap(({ url, match }) =>
    match.kind === 'found'
      ? [match.guide, ...(match.also ?? [])].filter(hasContent).map((guide) => ({ url, guide }))
      : []
  );

// A site's linked pages, each with its imported guides, read again when its links or their imports change. A page that
// can't be read (an IndexedDB error) has none
export const readPages = (links: GuideLink[]): Promise<LinkedPage[]> =>
  Promise.all(links.map(async ({ url }) => ({ url, guides: await getImportedGuides(url).catch(() => null) })));

// A site's linked guide pages, with their guides, loaded before its tab shows (at page load, or when it's turned on), so
// the tab, the achievement's solutions and the guide counts show complete
export type LoadedGuideSite = { links: GuideLink[]; pages: LinkedPage[] };

export const loadGuideSite = async (site: GuideSite): Promise<LoadedGuideSite> => {
  const pages = await readLinkedGuides(site);
  return { links: toGuideLinks(pages), pages };
};
