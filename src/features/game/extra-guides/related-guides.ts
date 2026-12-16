import { fetchOk } from '@ta-x-fetch';
import { onHost } from '@ta-x-site';
import { type Setting, settings } from '@ta-x-storage';

import { copiedHtml, getGuideLinks, isGuidePageLinked, pageKey, setGuideLinks } from '../shared';

import {
  forgetImportedGuides,
  getImportedGuides,
  handOverImportedGuides,
  importedGuides,
  importGuidesFrom
} from './imported-guides';

import type { ImportedGuide } from './imported-guide';

const { extraGuides } = settings.game;

// The sister sites (TrueAchievements itself, TrueTrophies, TrueSteamAchievements), whose versions of an achievement its
// page lists under Related Achievements and Trophies. No Preact here, as this also runs on the sister sites
export type RelatedSiteId = 'trueachievements' | 'truetrophies' | 'truesteamachievements';

export interface RelatedSite {
  id: RelatedSiteId;
  host: string;
  // The site's name as its address, which an imported guide says it came from, and its tab's name
  domain: string;
  label: string;
  enabled: Setting<boolean>;
}

export const relatedSites: RelatedSite[] = [
  {
    id: 'trueachievements',
    host: 'trueachievements.com',
    domain: 'TrueAchievements.com',
    label: 'TrueAchievements',
    enabled: extraGuides.showRelatedTrueAchievementsGuides
  },
  {
    id: 'truetrophies',
    host: 'truetrophies.com',
    domain: 'TrueTrophies.com',
    label: 'TrueTrophies',
    enabled: extraGuides.showRelatedTrueTrophiesGuides
  },
  {
    id: 'truesteamachievements',
    host: 'truesteamachievements.com',
    domain: 'TrueSteamAchievements.com',
    label: 'TrueSteamAchievements',
    enabled: extraGuides.showRelatedTrueSteamAchievementsGuides
  }
];

export const relatedSiteFor = (hostname: string): RelatedSite | undefined =>
  relatedSites.find(({ host }) => onHost(hostname, host));

// One of the achievement's versions with guides: its page, its game's name as the row writes it (e.g. Grand Theft Auto
// V (Xbox 360)), and how many guides the row counts
export interface RelatedRow {
  site: RelatedSiteId;
  href: string;
  name: string;
  guides: number;
}

// A solution from a version's page, with when it was posted, which orders guides of the same score
export type RelatedGuide = ImportedGuide & { posted?: string };

const oneLine = (element: Element | null | undefined): string => element?.textContent.replace(/\s+/g, ' ').trim() ?? '';

const count = (element: Element | null): number =>
  Number.parseInt(element?.textContent.replace(/[^0-9]/g, '') ?? '', 10) || 0;

// The Related side section's heading names the sister sites its rows are on
const relatedHeading = /^Related (Achievements and Trophies|Achievements|Trophies)$/;

// An achievement page's Related side section (from its late side column), if it has one
export const relatedSection = (root: ParentNode): Element | undefined =>
  [...root.querySelectorAll('section.purple')].find((candidate) =>
    relatedHeading.test(oneLine(candidate.querySelector(':scope > div')))
  );

// The rows of the Related section that count guides, on a sister site. A row without guides has nothing in its count
// cell
export const readRelatedRows = (root: ParentNode, baseUrl: string): RelatedRow[] =>
  [...(relatedSection(root)?.querySelectorAll('tr') ?? [])].flatMap((row) => {
    const link = row.querySelector('a[href]');
    const cell = row.querySelector('td.ri');
    const guides = cell?.querySelector('.fa-book') ? count(cell) : 0;

    if (!link || guides === 0) {
      return [];
    }

    const href = new URL(link.getAttribute('href') ?? '', baseUrl).href;
    const site = relatedSiteFor(new URL(href).hostname);

    return site ? [{ site: site.id, href, name: oneLine(link), guides }] : [];
  });

// The site's spoilers (a link revealing a hidden span through its script) as a details element, which needs no script
const openSpoilers = (body: Element): void => {
  body.querySelectorAll('div.spoiler').forEach((spoiler) => {
    const details = body.ownerDocument.createElement('details');
    const summary = body.ownerDocument.createElement('summary');
    summary.textContent = 'Spoiler';
    details.append(summary, ...(spoiler.querySelector('span.spoiler')?.childNodes ?? []));
    spoiler.replaceWith(details);
  });
};

// Every solution on a sister site's achievement page, with its author, votes, comments and when it was posted
export const readRelatedGuides = (page: Document, pageUrl: string): RelatedGuide[] =>
  [...page.querySelectorAll('main ul.posts > li.solution')].flatMap((solution) => {
    const body = solution.querySelector(':scope > article > .body')?.cloneNode(true);
    if (!(body instanceof Element)) {
      return [];
    }

    openSpoilers(body);
    const author = solution.querySelector(':scope > .gamer > a[href]');
    const info = solution.querySelector(':scope > article > .info');
    const posted = solution
      .querySelector(':scope > .gamer .info .fa-comment')
      ?.nextElementSibling?.getAttribute('data-date-utc');

    return {
      title: '',
      href: new URL(`#${solution.id}`, pageUrl).href,
      guide: copiedHtml(body, pageUrl),
      ...(author
        ? { author: oneLine(author), authorHref: new URL(author.getAttribute('href') ?? '', pageUrl).href }
        : {}),
      votes: { up: count(info?.querySelector('.pos') ?? null), down: count(info?.querySelector('.neg') ?? null) },
      comments: count(info?.querySelector('a.cmt') ?? null),
      ...(posted ? { posted } : {})
    };
  });

// Highest score (up votes less down votes) first, the oldest first among the same score
export const byScore = (a: RelatedGuide, b: RelatedGuide): number =>
  (b.votes ? b.votes.up - b.votes.down : 0) - (a.votes ? a.votes.up - a.votes.down : 0) ||
  (a.posted ?? '').localeCompare(b.posted ?? '');

// A version's page is an imported guide page like any other: its guides go in the imported guides' store and hand-over,
// and importing it links it to the game, so it's read again on each visit and forgotten once no game links it. No other
// version's page is read, so browsing a sister site doesn't fill the store
const related = 'gameAchievementsRelatedGuideUrl';

const isImportedPage = (url: string): boolean => isGuidePageLinked(related, pageKey(url));

const linkToGame = (game: string, url: string): void => {
  const links = getGuideLinks(related, game);

  if (!links.includes(pageKey(url))) {
    setGuideLinks(related, game, [...links, pageKey(url)]);
  }
};

const isEnabledOn = (url: string): boolean => relatedSiteFor(new URL(url).hostname)?.enabled.peek() === true;

export const getRelatedGuides = getImportedGuides;

// Unlinks a version's page from the game, as removing a guide link does: its guides are forgotten once no game links it
export const removeRelatedGuides = async (game: string, url: string): Promise<void> => {
  setGuideLinks(
    related,
    game,
    getGuideLinks(related, game).filter((link) => link !== pageKey(url))
  );

  if (!isImportedPage(url)) {
    await forgetImportedGuides(url);
  }
};

// TrueAchievements' own versions are fetched; the other sites' are opened in a background tab (they'd refuse the
// request), where our script reads them and hands them over. Resolves once stored, or once `signal` gives up
export const importRelatedGuides = async (game: string, url: string, signal?: AbortSignal): Promise<void> => {
  linkToGame(game, url);

  if (relatedSiteFor(new URL(url).hostname)?.id === 'trueachievements') {
    const response = await fetchOk(url, { signal });
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    await importedGuides.set(pageKey(url), readRelatedGuides(page, url));
    return;
  }

  await importGuidesFrom(url, signal);
};

// On another sister site: hands an imported version's solutions over, whether an import opened its page or the user
// visited it
export const handOverRelatedGuides = (page: Document, pageUrl: string): void => {
  if (isImportedPage(pageUrl)) {
    handOverImportedGuides(pageUrl, readRelatedGuides(page, pageUrl));
  }
};

// On TrueAchievements: an imported version's page, when the user visits it, stores its solutions again
export const refreshRelatedGuides = async (page: Document, pageUrl: string): Promise<void> => {
  if (isEnabledOn(pageUrl) && isImportedPage(pageUrl)) {
    await importedGuides.set(pageKey(pageUrl), readRelatedGuides(page, pageUrl));
  }
};
