import { timed } from '@ta-x-lib';
import { mountDetached, waitForElement } from '@ta-x-page';
import { GamesRegex } from '@ta-x-site';
import { applyLive } from '@ta-x-storage';
import { createPortal } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';

import { copiedReviewCount, copiedReviewCounts, setCopiedReviewCount } from './copied-review-counts';
import { loadReviewLinks } from './review-site-links';
import { reviewSiteList } from './review-site-list';

const noStop = (): void => undefined;

// The Reviews tab's label in the game's tab bar: a link on the game's other pages, and the selected tab's span on its
// Reviews tab. Each holds the count the site gives (span.alert > u: e.g. 4, or 1* with an official review, or * with
// only that) after "Reviews", or none
export const reviewsTabLabel = (tabs: Element): HTMLElement | undefined =>
  [...tabs.querySelectorAll<HTMLElement>(':scope li > a[href$="/reviews"], :scope li.selected > span')].find(
    (label) => label.firstChild?.textContent?.trim() === 'Reviews'
  );

// Adds the copied reviews to the count the site gives the tab, keeping its * for an official review; what it returns
// puts the count back as it was
const addToSiteCount = (count: Element, added: number): (() => void) => {
  const before = count.textContent;
  // A lone * is an official review and no user reviews
  const [, siteCount, official] = before.match(/^(\d*)(\*?)$/) ?? [];

  if (added === 0 || siteCount === undefined || before === '') {
    return noStop;
  }

  count.textContent = `${Number(siteCount) + added}${official}`;
  return () => {
    count.textContent = before;
  };
};

// A controller of the site's tab: the copied reviews of the sites turned on, added to its count, or a count of its own
// where the site shows none (span.alert > u, as the site draws one). The sites' settings apply live
export const ReviewsTabCount = ({ label }: { label: HTMLElement }) => {
  // The site's own count, looked for once: the count drawn here where it has none would be found after
  const [siteCount] = useState(() => label.querySelector(':scope > span.alert > u'));
  const shown = reviewSiteList.filter(({ enabled }) => enabled.value);
  const added = shown.reduce((total, { id }) => total + (copiedReviewCounts.value[id] ?? 0), 0);

  useLayoutEffect(() => applyLive(...reviewSiteList.map(({ enabled }) => enabled)), []);
  // A site turned on after the page started is read then: none is read while it's off
  const shownIds = shown.map(({ id }) => id).join();
  useEffect(() => {
    reviewSiteList
      .filter(({ id, enabled }) => enabled.value && copiedReviewCounts.value[id] === undefined)
      .forEach((site) => {
        void loadReviewLinks(site).then((links) => setCopiedReviewCount(site.id, copiedReviewCount(links)));
      });
  }, [shownIds]);
  useLayoutEffect(() => (siteCount ? addToSiteCount(siteCount, added) : noStop), [siteCount, added]);

  return !siteCount && added !== 0
    ? createPortal(
        <span class="alert">
          <u>{added}</u>
        </span>,
        label
      )
    : null;
};

// On any of a game's pages: the Reviews tab's count includes the reviews Extra Reviews copied, read from storage here
// and kept up to date on the Reviews tab as its imports finish. Mounted whatever the sites' settings, as they apply
// live; returns the stop, which puts the count back
export const countCopiedReviews = async (): Promise<() => void> => {
  if (!GamesRegex.Test.gameUrl()) {
    return noStop;
  }

  const tabs = await waitForElement('#divTabs');
  const label = tabs && reviewsTabLabel(tabs);

  if (!label) {
    return noStop;
  }

  // Only the sites turned on: the count adds no other, and most of the time every site is off
  await timed('Review sites: count', () =>
    Promise.all(
      reviewSiteList
        .filter(({ enabled }) => enabled.value)
        .map(async (site) => setCopiedReviewCount(site.id, copiedReviewCount(await loadReviewLinks(site))))
    )
  );

  return mountDetached(<ReviewsTabCount label={label} />).unmount;
};
