import { signal } from '@preact/signals';

import type { ReviewSiteId } from '../shared';

import type { ReviewLink } from './review-site-links';

// How many reviews each site has copied for the game whose pages are open: read from storage on any of the game's pages,
// and kept up to date by the Extra Reviews section as its imports finish. The Reviews tab's count adds the ones of the
// sites turned on
export const copiedReviewCounts = signal<Partial<Record<ReviewSiteId, number>>>({});

export const setCopiedReviewCount = (site: ReviewSiteId, count: number): void => {
  if (copiedReviewCounts.value[site] !== count) {
    copiedReviewCounts.value = { ...copiedReviewCounts.value, [site]: count };
  }
};

// A site's copied reviews among its linked pages: a staff review is one, each player's review another
export const copiedReviewCount = (links: ReviewLink[]): number =>
  links.reduce(
    (count, { review }) =>
      count + (review?.kind === 'staff' ? 1 : review?.kind === 'players' ? review.reviews.length : 0),
    0
  );
