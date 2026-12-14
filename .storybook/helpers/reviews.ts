import gamertagNationAdventureTime from '@ta-x-test-views/gamertag-nation-reviews/adventure-time.html?raw';
import gamertagNationAgeOfEmpires from '@ta-x-test-views/gamertag-nation-reviews/age-of-empires-2.html?raw';
import gamertagNationAsdivineDios from '@ta-x-test-views/gamertag-nation-reviews/asdivine-dios.html?raw';
import gamertagNationGForce from '@ta-x-test-views/gamertag-nation-reviews/g-force.html?raw';
import gamertagNationGears from '@ta-x-test-views/gamertag-nation-reviews/gears-of-war.html?raw';
import gamertagNationGtaV from '@ta-x-test-views/gamertag-nation-reviews/grand-theft-auto-v.html?raw';
import gamertagNationGtaVi from '@ta-x-test-views/gamertag-nation-reviews/gta-vi.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-reviews/lego-pirates.html?raw';
import gamertagNationRayman from '@ta-x-test-views/gamertag-nation-reviews/rayman-legends-retold.html?raw';
import gamertagNationThor from '@ta-x-test-views/gamertag-nation-reviews/thor.html?raw';
import gamertagNationTunic from '@ta-x-test-views/gamertag-nation-reviews/tunic.html?raw';
import gamertagNationVivaPinata from '@ta-x-test-views/gamertag-nation-reviews/viva-pinata.html?raw';
import playstationTrophiesAdventureTime from '@ta-x-test-views/playstation-trophies-review/adventure-time.html?raw';
import playstationTrophiesGta6 from '@ta-x-test-views/playstation-trophies-review/gta-6.html?raw';
import playstationTrophiesNotFound from '@ta-x-test-views/playstation-trophies-review/not-found.html?raw';
import playstationTrophiesRayman from '@ta-x-test-views/playstation-trophies-review/rayman-legends-retold.html?raw';
import xboxAchievementsAdventureTime from '@ta-x-test-views/xbox-achievements-review/adventure-time.html?raw';
import xboxAchievementsGears from '@ta-x-test-views/xbox-achievements-review/gears-of-war.html?raw';
import xboxAchievementsGtaV from '@ta-x-test-views/xbox-achievements-review/grand-theft-auto-v.html?raw';
import xboxAchievementsGta6 from '@ta-x-test-views/xbox-achievements-review/gta-6.html?raw';
import xboxAchievementsLegoPirates from '@ta-x-test-views/xbox-achievements-review/lego-pirates.html?raw';
import xboxAchievementsNotFound from '@ta-x-test-views/xbox-achievements-review/not-found.html?raw';
import xboxAchievementsRayman from '@ta-x-test-views/xbox-achievements-review/rayman-legends-retold.html?raw';
import xboxAchievementsThor from '@ta-x-test-views/xbox-achievements-review/thor.html?raw';
import xboxAchievementsVivaPinata from '@ta-x-test-views/xbox-achievements-review/viva-pinata.html?raw';

import { reviewSites, type ReviewSite } from '../../src/features/game/extra-reviews/review-sites';

import type { ReviewLink } from '../../src/features/game/extra-reviews/review-site-links';
import type { ReviewSiteId } from '../../src/features/game/shared';

import { standInSitePictures } from './pictures';
import { underSiteName } from './site-names';

// The Extra Reviews stories' review pages: each captured page read by its site's own reader, at the address it was
// captured from, as an import stores it, but for its reviews' authors (`underSiteName`)
export interface ReadReviewPage {
  site: ReviewSite;
  link: ReviewLink;
}

const shown = (review: ReviewLink['review']): ReviewLink['review'] => {
  switch (review?.kind) {
    case 'staff':
      return { ...underSiteName(review), html: standInSitePictures(review.html) };
    case 'players':
      return { ...review, reviews: review.reviews.map(underSiteName) };
    default:
      return review;
  }
};

const read = (id: ReviewSiteId, url: string, html: string): ReadReviewPage => {
  const site = reviewSites.find((reviewSite) => reviewSite.id === id) ?? reviewSites[0];
  const review = site.getReview(new DOMParser().parseFromString(html, 'text/html'), url);

  return { site, link: { url, review: shown(review), importing: false } };
};

// GTA 6's staff reviews (verdict, scores, sub-scores and the community's rating) and Gamertag Nation's players' reviews
// of GTA VI (its average, breakdown and one review); Gears of War's staff review, and its players' reviews on Gamertag
// Nation (three, each with its votes and comments).
// Adventure Time's old staff review on XboxAchievements and PlaystationTrophies, rated on Gamertag Nation but reviewed
// by no one; Rayman Legends Retold's new staff review on both, and nobody has rated it on Gamertag Nation; Thor's old
// staff review on XboxAchievements, rated on Gamertag Nation but reviewed by no one. PlaystationTrophies has no review
// of Gears of War (it isn't on PlayStation) or Thor: its 404, at the address each would have.
// LEGO Pirates', GTA V's and Viva Piñata's old staff reviews on XboxAchievements, their scores as pictures in the text:
// rated on Gamertag Nation, GTA V reviewed there by one player, Viva Piñata by two and LEGO Pirates by no one. Age of
// Empires II, G-Force, TUNIC and Asdivine Dios have only ratings, on Gamertag Nation. Neither of the other sites has a
// review of those four, nor PlaystationTrophies of these seven: its 404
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
  xboxAchievementsAdventureTime: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/',
    xboxAchievementsAdventureTime
  ),
  playstationTrophiesAdventureTime: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/',
    playstationTrophiesAdventureTime
  ),
  gamertagNationAdventureTime: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/adventure-time-explore-the-dungeon-because-i-dont-know/reviews/',
    gamertagNationAdventureTime
  ),
  xboxAchievementsRayman: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/rayman-legends-retold/review/',
    xboxAchievementsRayman
  ),
  playstationTrophiesRayman: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/rayman-legends-retold/review/',
    playstationTrophiesRayman
  ),
  gamertagNationRayman: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/rayman-legends-retold/reviews/',
    gamertagNationRayman
  ),
  xboxAchievementsThor: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/thor-the-video-game/review/',
    xboxAchievementsThor
  ),
  gamertagNationThor: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/thor-god-of-thunder/reviews/',
    gamertagNationThor
  ),
  playstationTrophiesGears: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/gears-of-war/review/',
    playstationTrophiesNotFound
  ),
  playstationTrophiesThor: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/thor-the-video-game/review/',
    playstationTrophiesNotFound
  ),
  xboxAchievementsLegoPirates: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/lego-pirates-of-the-caribbean/review/',
    xboxAchievementsLegoPirates
  ),
  gamertagNationLegoPirates: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/lego-pirates-of-the-caribbean/reviews/',
    gamertagNationLegoPirates
  ),
  playstationTrophiesLegoPirates: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/lego-pirates-of-the-caribbean/review/',
    playstationTrophiesNotFound
  ),
  xboxAchievementsGtaV: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/grand-theft-auto-v/review/',
    xboxAchievementsGtaV
  ),
  gamertagNationGtaV: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/grand-theft-auto-v-xbox-one/reviews/',
    gamertagNationGtaV
  ),
  playstationTrophiesGtaV: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/grand-theft-auto-v/review/',
    playstationTrophiesNotFound
  ),
  xboxAchievementsVivaPinata: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/viva-pinata/review/',
    xboxAchievementsVivaPinata
  ),
  gamertagNationVivaPinata: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/viva-pinata/reviews/',
    gamertagNationVivaPinata
  ),
  playstationTrophiesVivaPinata: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/viva-pinata/review/',
    playstationTrophiesNotFound
  ),
  xboxAchievementsAgeOfEmpires: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/age-of-empires-2-definitive-edition/review/',
    xboxAchievementsNotFound
  ),
  gamertagNationAgeOfEmpires: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/age-of-empires-ii-definitive-edition/reviews/',
    gamertagNationAgeOfEmpires
  ),
  playstationTrophiesAgeOfEmpires: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/age-of-empires-2-definitive-edition/review/',
    playstationTrophiesNotFound
  ),
  xboxAchievementsGForce: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/g-force/review/',
    xboxAchievementsNotFound
  ),
  gamertagNationGForce: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/g-force/reviews/',
    gamertagNationGForce
  ),
  playstationTrophiesGForce: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/g-force/review/',
    playstationTrophiesNotFound
  ),
  xboxAchievementsTunic: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/tunic/review/',
    xboxAchievementsNotFound
  ),
  gamertagNationTunic: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/tunic/reviews/',
    gamertagNationTunic
  ),
  playstationTrophiesTunic: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/tunic/review/',
    playstationTrophiesNotFound
  ),
  xboxAchievementsAsdivineDios: read(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/asdivine-dios/review/',
    xboxAchievementsNotFound
  ),
  gamertagNationAsdivineDios: read(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/asdivine-dios/reviews/',
    gamertagNationAsdivineDios
  ),
  playstationTrophiesAsdivineDios: read(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/asdivine-dios/review/',
    playstationTrophiesNotFound
  )
};

export type ReviewPage = keyof typeof reviewPages;

// Each game's own pages of those, for the stories to link, import and count: a site left out has no review of it
export const ownReviewPages = {
  gta6: ['xboxAchievementsGta6', 'playstationTrophiesGta6', 'gamertagNationGtaVi'],
  gearsOfWar: ['xboxAchievementsGears', 'gamertagNationGears'],
  adventureTime: ['xboxAchievementsAdventureTime', 'playstationTrophiesAdventureTime', 'gamertagNationAdventureTime'],
  rayman: ['xboxAchievementsRayman', 'playstationTrophiesRayman', 'gamertagNationRayman'],
  thor: ['xboxAchievementsThor', 'gamertagNationThor'],
  legoPirates: ['xboxAchievementsLegoPirates', 'gamertagNationLegoPirates'],
  gtaV: ['xboxAchievementsGtaV', 'gamertagNationGtaV'],
  vivaPinata: ['xboxAchievementsVivaPinata', 'gamertagNationVivaPinata'],
  ageOfEmpires: ['gamertagNationAgeOfEmpires'],
  gForce: ['gamertagNationGForce'],
  tunic: ['gamertagNationTunic'],
  asdivineDios: ['gamertagNationAsdivineDios']
} satisfies Record<string, ReviewPage[]>;

// A page for each site a game has no review on, for an import to find nothing at
export const missingReviewPages: Partial<Record<keyof typeof ownReviewPages, ReviewPage[]>> = {
  gearsOfWar: ['playstationTrophiesGears'],
  thor: ['playstationTrophiesThor'],
  legoPirates: ['playstationTrophiesLegoPirates'],
  gtaV: ['playstationTrophiesGtaV'],
  vivaPinata: ['playstationTrophiesVivaPinata'],
  ageOfEmpires: ['xboxAchievementsAgeOfEmpires', 'playstationTrophiesAgeOfEmpires'],
  gForce: ['xboxAchievementsGForce', 'playstationTrophiesGForce'],
  tunic: ['xboxAchievementsTunic', 'playstationTrophiesTunic'],
  asdivineDios: ['xboxAchievementsAsdivineDios', 'playstationTrophiesAsdivineDios']
};
