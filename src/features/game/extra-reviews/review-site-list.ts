import { ExternalRegex } from '@ta-x-site';
import { type Setting, settings } from '@ta-x-storage';

import { guideSiteDetails, type GuideSiteDetails, type ReviewSiteId } from '../shared';

import { getGamertagNationReviews, getReseroReview } from './review-pages';

import type { ImportedReview } from './imported-review';

const { extraReviews } = settings.game;

// A guide site as both ends know its reviews: TrueAchievements, where they're shown (review-sites.tsx adds its tab and
// copy), and the site itself, where readReviewPage reads its review pages. No Preact here, as this also runs on the
// sites
export type ListedReviewSite = GuideSiteDetails<ReviewSiteId> & {
  // Whether the site's reviews are turned on in the settings menu
  enabled: Setting<boolean>;
  // Whether a link is one of the site's review pages
  isReviewPage: (url: string) => boolean;
  // The review on one of its review pages, or null for a page that isn't one yet (Cloudflare's check)
  getReview: (reviewDocument: Document, reviewUrl: string) => ImportedReview | null;
};

// The sites' reviews, in their tabs' order (the guide sites')
export const reviewSiteList: ListedReviewSite[] = [
  {
    ...guideSiteDetails['xbox-achievements'],
    enabled: extraReviews.showXboxAchievementsReviews,
    isReviewPage: ExternalRegex.Test.xboxAchievementsReview,
    getReview: getReseroReview
  },
  {
    ...guideSiteDetails['playstation-trophies'],
    enabled: extraReviews.showPlaystationTrophiesReviews,
    isReviewPage: ExternalRegex.Test.playstationTrophiesReview,
    getReview: getReseroReview
  },
  {
    ...guideSiteDetails['gamertag-nation'],
    enabled: extraReviews.showGamertagNationReviews,
    isReviewPage: ExternalRegex.Test.gamertagNationReviews,
    getReview: getGamertagNationReviews
  }
];
