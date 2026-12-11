import { IndexedDbService } from '@ta-x-storage';

import {
  guidePageFor,
  guideSiteDetails,
  handedOverPages,
  isGuidePageLinked,
  linkedGuidePages,
  pageKey,
  reviewPageFor,
  type GuideSiteDetails
} from '../shared';

import type { ImportedReview } from './imported-review';

// Reviews read from a guide site's own review page (the sites block background requests), handed over to
// TrueAchievements as the shared hand-over describes, and kept under the review page's address
export const importedReviews = new IndexedDbService<ImportedReview>('trueachievements-extra', 'imported-reviews');

const kinds = ['staff', 'players', 'not-found'];

const reviews = handedOverPages<ImportedReview>({
  prefix: 'importedReviews:',
  store: importedReviews,
  isValid: (value): value is ImportedReview =>
    typeof value === 'object' && value !== null && kinds.includes((value as { kind?: unknown }).kind as string),
  expected: 'a review',
  noun: 'review',
  logArea: 'import-reviews'
});

// On the guide site: hand the page's review over to TrueAchievements
export const handOverImportedReview = reviews.handOver;

// On TrueAchievements: move every review page's handed over review into IndexedDB
export const takeAllHandedOverReviews = reviews.takeAll;

// The review read from a review page when the user last visited it, or null if they haven't
export const getImportedReview = reviews.get;

// Opens the review page in a background tab, where our script reads it, then stores it and closes the tab
export const importReviewFrom = reviews.importFrom;

// Forgets a review page's stored review once no game links the site's guide page it comes from (checked after this
// game's links were saved), so linking it again reads it afresh, as a guide page's guides are
export const forgetImportedReview = async (
  site: Pick<GuideSiteDetails, 'id' | 'setting'>,
  reviewPage: string
): Promise<void> => {
  const guidePage = guidePageFor(site.id, reviewPage);

  if (guidePage && !isGuidePageLinked(site.setting, pageKey(guidePage))) {
    await reviews.forget(reviewPage);
  }
};

// Forgets the stored review of every review page no game links (a game links a site's guide page, which gives its
// review page): a review page's review is kept whenever the user visits it, linked or not
export const forgetUnlinkedReviewPages = async (): Promise<void> => {
  const linked = new Set(
    [...linkedGuidePages()].flatMap((guidePage) =>
      Object.values(guideSiteDetails).flatMap(({ id }) => {
        const reviewPage = reviewPageFor(id, guidePage);
        return reviewPage ? [pageKey(reviewPage)] : [];
      })
    )
  );
  const unlinked = (await importedReviews.keys()).filter((key) => !linked.has(key));

  await Promise.all(unlinked.map((key) => importedReviews.delete(key)));
};
