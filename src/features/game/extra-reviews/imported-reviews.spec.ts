import { logger } from '@ta-x-lib';

import { guideSiteDetails, setGuideLinks } from '../shared';

import {
  forgetImportedReview,
  forgetUnlinkedReviewPages,
  getImportedReview,
  handOverImportedReview,
  importedReviews,
  takeAllHandedOverReviews
} from './imported-reviews';

import type { ImportedReview } from './imported-review';

describe('game/extra-reviews/imported-reviews', () => {
  const reviewUrl = 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/';
  const review: ImportedReview = { kind: 'not-found', readAt: 1 };

  test('should move a handed over review into IndexedDB under its page, however its address was written', async () => {
    handOverImportedReview('https://xboxachievements.com/game/grand-theft-auto-6/review', review);

    expect(await getImportedReview(reviewUrl)).toEqual(review);
    expect(GM_listValues().filter((key) => key.startsWith('importedReviews:'))).toEqual([]);
  });

  test("should drop a hand-over that isn't a review, and still take the others", async () => {
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    const badKey = 'importedReviews:https://www.xboxachievements.com/game/a-bad-value/review/';
    GM_setValue(badKey, JSON.stringify({ kind: 'guide' }));
    handOverImportedReview(reviewUrl, review);

    await takeAllHandedOverReviews();

    expect(GM_listValues().filter((key) => key.startsWith('importedReviews:'))).toEqual([]);
    expect(await importedReviews.keys()).toEqual([reviewUrl]);
    expect(warn).toHaveBeenCalledWith('import-reviews', `"${badKey}" isn't a review, so it's dropped`);
  });

  test("should forget a review page's review once no game links its guide page, and keep it while one does", async () => {
    const xbox = guideSiteDetails['xbox-achievements'];
    handOverImportedReview(reviewUrl, review);
    await takeAllHandedOverReviews();
    // Another game still links GTA 6's guide page
    setGuideLinks(xbox.setting, 'Grand-Theft-Auto-VI-PC', [
      'https://www.xboxachievements.com/game/grand-theft-auto-6/guide/'
    ]);

    await forgetImportedReview(xbox, reviewUrl);
    expect(await importedReviews.keys()).toEqual([reviewUrl]);

    setGuideLinks(xbox.setting, 'Grand-Theft-Auto-VI-PC', []);
    await forgetImportedReview(xbox, reviewUrl);
    expect(await importedReviews.keys()).toEqual([]);
  });

  test("should forget the review of a page no game links, keeping the linked pages' reviews on every site", async () => {
    const gtnReviews = 'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews/';
    const unlinked = 'https://www.playstationtrophies.org/game/outlast/review/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Grand-Theft-Auto-VI', [
      'https://www.xboxachievements.com/game/grand-theft-auto-6/guide/'
    ]);
    setGuideLinks('gameAchievementsGamertagNationGuideUrl', 'Grand-Theft-Auto-VI', [
      'https://www.gamertagnation.com/game/grand-theft-auto-vi/guides/'
    ]);
    await Promise.all([reviewUrl, gtnReviews, unlinked].map((url) => importedReviews.set(url, review)));

    await forgetUnlinkedReviewPages();

    expect((await importedReviews.keys()).sort()).toEqual([gtnReviews, reviewUrl].sort());
  });
});
