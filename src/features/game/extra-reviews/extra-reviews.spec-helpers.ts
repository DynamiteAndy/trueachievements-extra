import { readFixtureDocument, setHtml, setSettings, tick } from '@ta-x-test';

import { setGuideLinks } from '../shared';

import { handOverImportedReview } from './imported-reviews';
import { getGamertagNationReviews, getReseroReview } from './review-pages';
import { loadReviewLinks } from './review-site-links';
import { reviewSiteList } from './review-site-list';

import type { ImportedReview } from './imported-review';

// GTA VI's pages on XboxAchievements and Gamertag Nation: its guide pages, which link it, and its review pages
export const gta6 = {
  xboxGuide: 'https://www.xboxachievements.com/game/grand-theft-auto-6/guide/',
  xboxReview: 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/',
  gtnGuides: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/guides/',
  gtnReviews: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews/'
} as const;

// A captured review page (its path under test/html, without .html) as the site's reader reads it at `url`. A page
// that reads nothing fails here, rather than as a count or a copy that's wrong later
export const readReviewFixture = (fixture: string, url: string): ImportedReview => {
  const reviewDocument = readFixtureDocument(`@ta-x-test-views/${fixture}.html`);
  const read = url.includes('gamertagnation.com')
    ? getGamertagNationReviews(reviewDocument, url)
    : getReseroReview(reviewDocument, url);

  if (!read) {
    throw new Error(`${fixture} read nothing`);
  }

  return read;
};

// A captured review page, read and handed over from its review site, as its background tab hands it
export const handOverReviewFixture = (fixture: string, url: string): void =>
  handOverImportedReview(url, readReviewFixture(fixture, url));

// GTA VI's XboxAchievements review and Gamertag Nation players' reviews, linked to `game` and read
export const linkReviews = (game = 'Grand-Theft-Auto-VI'): void => {
  setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', game, [gta6.xboxGuide]);
  setGuideLinks('gameAchievementsGamertagNationGuideUrl', game, [gta6.gtnGuides]);
  handOverReviewFixture('xbox-achievements-review/gta-6', gta6.xboxReview);
  handOverReviewFixture('gamertag-nation-reviews/gta-vi', gta6.gtnReviews);
};

// Waits for the sites' first reads on the page, and what follows them (a count set, its render), as a site turned on
// live is read then
export const reviewReadsSettled = async (): Promise<void> => {
  await Promise.all(reviewSiteList.map(loadReviewLinks));
  await tick();
};

// A game's Reviews tab on TrueAchievements (its page under test/html/game-reviews), with the given Extra Reviews
// settings on, and the feature under test started on it (and stopped when the test ends)
export const openReviewsWith = async (
  start: () => Promise<() => void>,
  fixture = 'gta-vi-official-and-user-review',
  game = 'Grand-Theft-Auto-VI',
  on: Record<string, boolean> = {}
): Promise<void> => {
  setHtml(`@ta-x-test-views/game-reviews/${fixture}.html`, {
    url: `https://www.trueachievements.com/game/${game}/reviews`
  });
  setSettings(Object.fromEntries(Object.entries(on).map(([name, value]) => [`game.extraReviews.${name}`, value])));
  onTestFinished(await start());
};
