import { signal } from '@preact/signals';

import type { ReviewSiteId } from '../shared';

import type { PlayerReview } from './imported-review';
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

// What a site's pages copy into the main column, one at a time: each staff review, and each player's review on a
// players' reviews page
export type CopiedEntry = { link: ReviewLink; player?: PlayerReview };

export const copiedEntries = (links: ReviewLink[]): CopiedEntry[] =>
  links.flatMap((link) => {
    switch (link.review?.kind) {
      case 'staff':
        return [{ link }];
      case 'players':
        return link.review.reviews.map((player) => ({ link, player }));
      default:
        return [];
    }
  });

// A site's copied reviews among its linked pages, as the main column pages through them
export const copiedReviewCount = (links: ReviewLink[]): number => copiedEntries(links).length;
