import { timed } from '@ta-x-lib';
import { mount, waitForElement, waitForSideColumnSlot } from '@ta-x-page';
import { reloadOnReturn } from '@ta-x-storage';

import { guideLinkKeys, type ReviewSiteId } from '../shared';

import { ExtraReviews } from './ExtraReviews';
import { readOfficialReview } from './OfficialReview';
import { loadReviewLinks, type ReviewLink } from './review-site-links';
import { reviewSites } from './review-sites';

const noStop = (): void => undefined;

// A full section of the side column (not one of its small panels)
const sideSection = 'section:not(.smallpanel)';

// The Extra Reviews section, with a tab for each site that's turned on (none: no section), at the top of the side
// column of a game's Reviews tab; each site's review goes at the top of the main column's reviews. Each site's
// review pages are read first, so the section shows complete. Mounted whatever the sites' settings, as they apply live
// (ExtraReviews reads them); returns the stop, which takes the section and the copied review away
export const importReviews = async (): Promise<() => void> => {
  const holder = await waitForElement<HTMLElement>('main .game-review-holder');

  if (!holder) {
    return noStop;
  }

  reloadOnReturn(guideLinkKeys);

  // Every site, the ones turned off too, so turning one on shows it at once
  const initialLinks = Object.fromEntries(
    await timed('Review sites: load', () =>
      Promise.all(reviewSites.map(async (site) => [site.id, await loadReviewLinks(site)] as const))
    )
  ) as Record<ReviewSiteId, ReviewLink[]>;

  // The Reviews tab's side sections come after the page has loaded (the site fetches them from ?sbonly=1), so they're
  // waited for, rather than the page's parse
  await waitForElement(`.main aside > ${sideSection}`);
  const slot = await waitForSideColumnSlot();
  if (!slot) {
    return noStop;
  }

  // Under the site's own Official Site Review (the section with its review ring), where there is one
  const officialReview = [...slot.parent.querySelectorAll(`:scope > ${sideSection}`)].find((section) =>
    section.querySelector('.review-score')
  );

  // Else, the official review the main column shows in full, which the section draws as the side column's own while a
  // review is copied
  const root = mount(
    <ExtraReviews
      sites={reviewSites}
      initialLinks={initialLinks}
      holder={holder}
      officialReview={officialReview ? undefined : readOfficialReview(holder)}
    />,
    slot.parent,
    officialReview ? officialReview.nextSibling : slot.before
  );

  return root.unmount;
};
