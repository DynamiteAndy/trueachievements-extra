import { whenParsed } from '@ta-x-page';
import { onHost } from '@ta-x-site';

import { readPageUrl } from '../shared';

import { handOverImportedReview } from './imported-reviews';
import { reviewSiteList } from './review-site-list';

// Runs on a guide site's own review pages (visited by the user, or opened by an import): hands the page's review over
// to TrueAchievements, for that game's Reviews tab to show
export const readReviewPage = async (): Promise<void> => {
  const site = reviewSiteList.find(({ host }) => onHost(window.location.hostname, host));

  if (!site || !site.enabled.peek() || !site.isReviewPage(window.location.href)) {
    return;
  }

  // The script starts before the page has loaded
  await whenParsed();

  const url = readPageUrl();
  const review = site.getReview(document, url);

  // Handed over when the site has no review too, so an import waiting for it finishes (with none). Cloudflare's check
  // gives none: the review page loads in its place once the browser passes it, and is read then
  if (review) {
    handOverImportedReview(url, review);
  }
};
