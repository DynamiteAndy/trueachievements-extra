import { applyLive } from '@ta-x-storage';
import { AskLoader, useTabs } from '@ta-x-ui';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';

import {
  GuideLinks,
  linkImports,
  TabbedSection,
  useKeptInPlace,
  type ReviewSiteId,
  type SiteLinksWording
} from '../../shared';
import { copiedReviewCount, setCopiedReviewCount } from '../copied-review-counts';
import { CopiedReview } from '../CopiedReview';
import { forgetImportedReview, getImportedReview, importReviewFrom } from '../imported-reviews';
import { OfficialReview, type SiteOfficialReview } from '../OfficialReview';
import { linkReviewPage, unlinkReviewPage, type ReviewLink } from '../review-site-links';
import { ReviewVerdict } from '../ReviewVerdict';
import styles from '../styles';

import type { PlayerReview } from '../imported-review';
import type { ReviewSite } from '../review-sites';

const reviewWording: SiteLinksWording = { page: 'review page', content: 'reviews', tab: 'review tab' };

// A review page's row once its review has been read
const reviewStatus = ({ review }: ReviewLink): string | null => {
  switch (review?.kind) {
    case undefined:
      return null;
    case 'not-found':
      return 'Not found';
    case 'staff':
      return review.score ? `Review, ${review.score.text}` : 'Review';
    case 'players':
      return review.reviews.length === 1 ? '1 review' : `${review.reviews.length} reviews`;
  }
};

// What a site's pages copy into the main column, one at a time: each staff review, and each player's review on a
// players' reviews page
type CopiedEntry = { link: ReviewLink; player?: PlayerReview };

const copiedEntries = (links: ReviewLink[]): CopiedEntry[] =>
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

interface ExtraReviewsProps {
  // Every site, in their tabs' order: each has a tab while its reviews are turned on in the settings menu
  sites: ReviewSite[];
  // Every site's review pages, read before the section mounts, so a site shows complete, and at once when it's
  // turned on
  initialLinks: Record<ReviewSiteId, ReviewLink[]>;
  // The site's reviews' holder in the main column (div.game-review-holder), where the selected site's review is copied
  holder: HTMLElement;
  // The site's official review where the main column shows it in full (a game with no user reviews), drawn as the side
  // column's Official Site Review above the section while a review is copied
  officialReview?: SiteOfficialReview;
}

// The side column section of a game's Reviews tab: a tabbed section with a tab for each site turned on (none while no
// site is), each with the site's verdict and its linked review pages. The selected site's review is copied into the
// main column, at the top of the site's own reviews. The sites' settings apply live (read with .value)
export const ExtraReviews = ({ sites, initialLinks, holder, officialReview }: ExtraReviewsProps) => {
  const [links, setLinks] = useState(initialLinks);
  // The copied review on show for each site with several (the first until another is chosen)
  const [pages, setPages] = useState<Partial<Record<ReviewSiteId, number>>>({});
  const shown = sites.filter(({ enabled }) => enabled.value);

  // A site's copied reviews, and the one on show: the main column shows it, and its tab's verdict is its
  const onShow = (site: ReviewSiteId) => {
    const copied = copiedEntries(links[site]);
    const page = Math.max(0, Math.min(pages[site] ?? 0, copied.length - 1));
    return { copied, page, entry: copied.at(page) };
  };

  const tabs = useTabs(shown[0]?.id ?? '');
  const keep = useKeptInPlace();
  // The section's tabs stay where they were clicked, and a copied review's pagination too
  const select = (id: string): void => {
    keep(holder.ownerDocument.querySelector(`.${styles.extraReviews}`));
    tabs.select(id);
  };
  const turnPage = (site: ReviewSiteId, page: number, bar: Element | null): void => {
    keep(bar);
    setPages((before) => ({ ...before, [site]: page }));
  };
  const selected = shown.find(({ id }) => id === tabs.selected) ?? shown[0];

  // Registered before the next paint, and gone with the section (a useEffect cleanup runs after the next paint)
  useLayoutEffect(() => applyLive(...sites.map(({ enabled }) => enabled)), [sites]);

  // The Reviews tab's count follows the reviews copied, as imports finish and links are removed
  useEffect(() => {
    sites.forEach(({ id }) => setCopiedReviewCount(id, copiedReviewCount(links[id])));
  }, [sites, links]);

  const update = (site: ReviewSiteId, url: string, changes: Partial<ReviewLink>): void =>
    setLinks((current) => ({
      ...current,
      [site]: current[site].map((link) => (link.url === url ? { ...link, ...changes } : link))
    }));

  // Importing a site's review page, or reading a new link's when it's been read already
  const importsFor = (site: ReviewSiteId) =>
    linkImports({
      queue: `reviews:${site}`,
      read: getImportedReview,
      importFrom: importReviewFrom,
      toChanges: (review): Partial<ReviewLink> => ({ review }),
      update: (url, changes) => update(site, url, changes),
      logArea: 'import-reviews',
      noun: 'review'
    });
  const importLink = (site: ReviewSiteId, url: string): Promise<void> => importsFor(site).importLink(url);

  // A new link is saved and its review read straight away, unless it's been read already; false if it isn't one of the
  // site's pages for a game
  const add = (site: ReviewSite, value: string): boolean => {
    const url = linkReviewPage(site, value);

    if (!url) {
      return false;
    }

    if (links[site.id].some((link) => link.url === url)) {
      return true;
    }

    setLinks((current) => ({
      ...current,
      [site.id]: [...(site.multiple ? current[site.id] : []), { url, review: null, importing: false }]
    }));

    // A one-page site's new link replaced its old one: that page's review goes, unless another game links it
    if (!site.multiple) {
      links[site.id].forEach((link) => forget(site, link.url));
    }
    // Not awaited: the row shows "Importing…" meanwhile
    void importsFor(site.id).readLink(url);
    return true;
  };

  // Drops a review page's stored review once no game links it, so adding it again imports it afresh, and its import if
  // it's waiting its turn
  const forget = (site: ReviewSite, url: string): void => {
    importsFor(site.id).cancel(url);
    forgetImportedReview(site, url).catch(() => undefined);
  };

  const remove = (site: ReviewSite, url: string): void => {
    unlinkReviewPage(site, url);
    forget(site, url);
    setLinks((current) => ({ ...current, [site.id]: current[site.id].filter((link) => link.url !== url) }));
  };

  if (!selected) {
    return null;
  }

  const current = onShow(selected.id);

  return (
    <>
      {officialReview && current.entry && <OfficialReview review={officialReview} />}
      <TabbedSection
        class={styles.extraReviews}
        selected={selected.id}
        onSelect={select}
        tabGroupId={tabs.tabGroupId}
        tabs={shown.map((site) => {
          const read = onShow(site.id).entry?.link ?? links[site.id].find(({ review }) => review);

          return {
            id: site.id,
            label: site.label,
            content: (
              <AskLoader status="loaded">
                {/* One block in the loader's row, so the verdict sits above the linked pages */}
                <div class={styles.extraReviewsPanel}>
                  {read && <ReviewVerdict site={site} link={read} />}
                  <GuideLinks
                    site={site.domain}
                    links={links[site.id]}
                    status={reviewStatus}
                    wording={reviewWording}
                    multiple={site.multiple}
                    askInformation={site.askInformation}
                    askLabel={site.askLabel}
                    onAdd={(value) => add(site, value)}
                    onRemove={(url) => remove(site, url)}
                    onImport={(url) => {
                      void importLink(site.id, url);
                    }}
                  />
                </div>
              </AskLoader>
            )
          };
        })}
      />
      {current.entry && (
        <CopiedReview
          key={selected.id}
          site={selected}
          link={current.entry.link}
          player={current.entry.player}
          holder={holder}
          pagination={
            current.copied.length > 1
              ? {
                  page: current.page,
                  pages: current.copied.length,
                  onPage: (page, bar) => turnPage(selected.id, page, bar)
                }
              : undefined
          }
        />
      )}
    </>
  );
};
