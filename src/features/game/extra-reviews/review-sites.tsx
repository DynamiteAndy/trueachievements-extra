import type { ComponentChildren } from 'preact';

import { reviewSiteList, type ListedReviewSite } from './review-site-list';

// A guide site whose reviews are shown on a game's Reviews tab: its entry in review-site-list, with its tab's copy. The
// sites answer background requests with a Cloudflare challenge, so their reviews are read from the review page in a tab
// the user's browser opens (importReviewFrom in imported-reviews, and readReviewPage on the sites)
export type ReviewSite = ListedReviewSite & {
  // Shown above the field for adding a page, when the game has none, and the field's label
  askInformation: ComponentChildren;
  askLabel: string;
};

const defineReviewSite = (site: ListedReviewSite, askLabel: string): ReviewSite => ({
  ...site,
  askInformation: (
    <>
      Please enter a link to this game on{' '}
      <a href={site.url} target="_blank" rel="noopener noreferrer">
        {site.domain}
      </a>{' '}
      (its guide, review or any of its pages), I'll remember it next time!
    </>
  ),
  askLabel
});

const reviewSiteAskLabels: Record<ListedReviewSite['id'], string> = {
  'xbox-achievements': 'XboxAchievements Url',
  'playstation-trophies': 'PlaystationTrophies Url',
  'gamertag-nation': 'GamertagNation Url'
};

// The sites whose reviews are shown on a game's Reviews tab, in review-site-list's order (their tabs')
export const reviewSites: ReviewSite[] = reviewSiteList.map((site) =>
  defineReviewSite(site, reviewSiteAskLabels[site.id])
);
