import { GamesRegex } from '@ta-x-site';

import {
  getGuideLinks,
  guidePageFor,
  pageKey,
  reviewPageFor,
  setGuideLinks,
  type ReviewSiteId,
  type SiteLink
} from '../shared';

import { getImportedReview } from './imported-reviews';

import type { ImportedReview } from './imported-review';
import type { ListedReviewSite } from './review-site-list';

// One of the game's review pages on a site, and its review once read (null until then)
export type ReviewLink = SiteLink & { review: ImportedReview | null };

// The game's name as the site writes it (e.g. Grand-Theft-Auto-VI), from the game's tab links: the Reviews tab has no
// link to the game in its header, as a game's other pages have, and its address keeps whatever case it was typed in
// (/game/grand-theft-auto-vi/reviews is served as is), which would file links under a second name. The address only
// when the tabs are missing
const getGameName = (): string => {
  const tab = document.querySelector<HTMLAnchorElement>('#divTabs a[href*="/game/"]');
  const name = tab ? GamesRegex.Extract.gameName(tab.href) : '';

  return name === '' ? GamesRegex.Extract.gameName(window.location.href) : name;
};

// The review page of each of the game's linked pages on a site, once each: the game links the site's guide page, which
// gives its review page
const reviewPagesOf = (site: ListedReviewSite, guidePages: string[]): string[] => [
  ...new Set(guidePages.flatMap((guidePage) => reviewPageFor(site.id, guidePage) ?? []).map(pageKey))
];

// The game's review pages on a site, each with its review read once (none without a game name). Unread (an IndexedDB
// error) reads as not imported, so the section still shows
const readReviewLinks = async (site: ListedReviewSite): Promise<ReviewLink[]> => {
  const game = getGameName();

  if (game === '') {
    return [];
  }

  return Promise.all(
    reviewPagesOf(site, getGuideLinks(site.setting, game)).map(async (url) => ({
      url,
      review: await getImportedReview(url).catch(() => null),
      importing: false
    }))
  );
};

// Each site's first read on this page, shared: the Reviews tab's count and its section both start from it, rather than
// each reading the same links and reviews. What happens after (an import, a link removed) the section keeps itself
const firstReads = new Map<ReviewSiteId, Promise<ReviewLink[]>>();

// The game's review pages on a site as the page started with them
export const loadReviewLinks = (site: ListedReviewSite): Promise<ReviewLink[]> => {
  const read = firstReads.get(site.id) ?? readReviewLinks(site);
  firstReads.set(site.id, read);
  return read;
};

// Forgets the page's first reads, as a new page would (specs, between tests)
export const forgetReviewLinkReads = (): void => firstReads.clear();

// Links one of the site's pages for the game (its guide, review or any other), as its guide page, the one link its
// guides and its review share. Returns its review page, or null if it isn't one of the site's game pages or there's no
// game name to keep it under
export const linkReviewPage = (site: ListedReviewSite, value: string): string | null => {
  const game = getGameName();
  const guidePage = guidePageFor(site.id, value);

  if (game === '' || !guidePage) {
    return null;
  }

  const links = getGuideLinks(site.setting, game);
  const link = pageKey(guidePage);

  if (!links.includes(link)) {
    setGuideLinks(site.setting, game, [...(site.multiple ? links : []), link]);
  }

  return reviewPagesOf(site, [link])[0] ?? null;
};

// Unlinks a review page: the game's link to the site's guide page it came from goes, for its guides as well
export const unlinkReviewPage = (site: ListedReviewSite, reviewPage: string): void => {
  const game = getGameName();

  if (game === '') {
    return;
  }

  setGuideLinks(
    site.setting,
    game,
    getGuideLinks(site.setting, game).filter((guidePage) => !reviewPagesOf(site, [guidePage]).includes(reviewPage))
  );
};
