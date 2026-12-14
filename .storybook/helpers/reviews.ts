import gamertagNationGears from '@ta-x-test-views/gamertag-nation-reviews/gears-of-war.html?raw';
import gamertagNationGtaVi from '@ta-x-test-views/gamertag-nation-reviews/gta-vi.html?raw';
import gamertagNationBunker from '@ta-x-test-views/gamertag-nation-reviews/no-ratings.html?raw';
import gamertagNationDigimon from '@ta-x-test-views/gamertag-nation-reviews/no-reviews.html?raw';
import playstationTrophiesGta6 from '@ta-x-test-views/playstation-trophies-review/gta-6.html?raw';
import playstationTrophiesOutlast from '@ta-x-test-views/playstation-trophies-review/no-score-box.html?raw';
import xboxAchievementsGears from '@ta-x-test-views/xbox-achievements-review/gears-of-war.html?raw';
import xboxAchievementsGta6 from '@ta-x-test-views/xbox-achievements-review/gta-6.html?raw';
import xboxAchievementsNotFound from '@ta-x-test-views/xbox-achievements-review/not-found.html?raw';

import { reviewSites, type ReviewSite } from '../../src/features/game/extra-reviews/review-sites';

import type { ReviewLink } from '../../src/features/game/extra-reviews/review-site-links';
import type { ReviewSiteId } from '../../src/features/game/shared';

// The Extra Reviews stories' review pages: each captured page read by its site's own reader, at the address it was
// captured from, as an import stores it
export interface ReadReviewPage {
  site: ReviewSite;
  link: ReviewLink;
}

const read = (id: ReviewSiteId, url: string, html: string): ReadReviewPage => {
  const site = reviewSites.find((reviewSite) => reviewSite.id === id) ?? reviewSites[0];

  return {
    site,
    link: { url, review: site.getReview(new DOMParser().parseFromString(html, 'text/html'), url), importing: false }
  };
};

// GTA 6's staff reviews (verdict, scores, sub-scores and the community's rating) and Gamertag Nation's players' reviews
// of GTA VI (its average, breakdown and one review); Gears of War's staff review, and its players' reviews on Gamertag
// Nation (three, each with its votes and comments); Outlast's old review on PlaystationTrophies (no score box); Digimon
// Survive, rated once and reviewed by no one; Bunker Tidy Up, not rated; and a game XboxAchievements doesn't know
export const reviewPages = {
  xboxAchievementsGta6: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/grand-theft-auto-6/review/',
    xboxAchievementsGta6
  ),
  xboxAchievementsGears: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/gears-of-war/review/',
    xboxAchievementsGears
  ),
  playstationTrophiesGta6: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/grand-theft-auto-6/review/',
    playstationTrophiesGta6
  ),
  playstationTrophiesOldReview: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/outlast/review/',
    playstationTrophiesOutlast
  ),
  gamertagNationGtaVi: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews/',
    gamertagNationGtaVi
  ),
  gamertagNationGears: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/gears-of-war/reviews/',
    gamertagNationGears
  ),
  gamertagNationRatedNotReviewed: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/digimon-survive/reviews/',
    gamertagNationDigimon
  ),
  gamertagNationNotRated: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/bunker-tidy-up/reviews/',
    gamertagNationBunker
  ),
  xboxAchievementsNotFound: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/wagon-keep/review/',
    xboxAchievementsNotFound
  )
};

export type ReviewPage = keyof typeof reviewPages;
