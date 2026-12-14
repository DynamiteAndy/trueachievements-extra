import { useEffect } from 'preact/hooks';

import { SiteSection, useSiteLinks, type ReviewSiteId, type SiteLinksWording } from '../../shared';
import { copiedEntries, copiedReviewCount, setCopiedReviewCount } from '../copied-review-counts';
import { forgetImportedReview, getImportedReview, importReviewFrom } from '../imported-reviews';
import { OfficialReview, type SiteOfficialReview } from '../OfficialReview';
import { copiedReviewPost, reviewList } from '../review-posts';
import { linkReviewPage, unlinkReviewPage, type ReviewLink } from '../review-site-links';
import { ReviewVerdict } from '../ReviewVerdict';
import styles from '../styles';

import type { ImportedReview } from '../imported-review';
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

interface ExtraReviewsProps {
  // Every site, in their tabs' order: each has a tab while its reviews are turned on in the settings menu
  sites: ReviewSite[];
  // Every site's review pages, read before the section mounts, so a site shows complete, and at once when it's
  // turned on
  initialLinks: Record<ReviewSiteId, ReviewLink[]>;
  // The site's reviews' holder in the main column (div.game-review-holder), where the sites' reviews are copied
  holder: HTMLElement;
  // The site's official review where the main column shows it in full (a game with no user reviews), drawn as the side
  // column's Official Site Review above the section while a review is copied
  officialReview?: SiteOfficialReview;
}

// The side column section of a game's Reviews tab: a tabbed section with a tab for each site turned on (none while no
// site is), each with the site's verdict and its linked review pages. Each site's review is copied into the main
// column, in the sites' order at the top of the site's own reviews, as Extra Guides puts its guides
export const ExtraReviews = ({ sites, initialLinks, holder, officialReview }: ExtraReviewsProps) => {
  const siteLinks = useSiteLinks<ReviewSite, ReviewLink, ImportedReview>({
    sites,
    initialLinks,
    feature: 'reviews',
    read: getImportedReview,
    importFrom: importReviewFrom,
    toChanges: (review) => ({ review }),
    logArea: 'import-reviews',
    noun: 'review',
    newLink: (url) => ({ url, review: null, importing: false }),
    link: (site, value) => linkReviewPage(site, value),
    unlink: (site, url) => unlinkReviewPage(site, url),
    // Unless another game links it, so adding it again imports it afresh
    forget: (site, url) => {
      forgetImportedReview(site, url).catch(() => undefined);
    }
  });
  const { links } = siteLinks;

  // The Reviews tab's count follows the reviews copied, as imports finish and links are removed
  useEffect(() => {
    sites.forEach(({ id }) => setCopiedReviewCount(id, copiedReviewCount(links[id])));
  }, [sites, links]);

  return (
    <SiteSection
      class={styles.extraReviews}
      sites={sites}
      siteLinks={siteLinks}
      linksList={(site) => ({
        site: site.domain,
        status: reviewStatus,
        wording: reviewWording,
        askInformation: site.askInformation,
        askLabel: site.askLabel
      })}
      // One block in the loader's row, so the verdict, of the review on show (or the first read), sits above the
      // linked pages
      panel={(site, list, page) => {
        const read = copiedEntries(links[site.id]).at(page)?.link ?? links[site.id].find(({ review }) => review);

        return (
          <div class={styles.extraReviewsPanel}>
            {read && <ReviewVerdict site={site} link={read} />}
            {list}
          </div>
        );
      }}
      postsFor={(site) =>
        copiedEntries(links[site.id]).flatMap(({ link, player }) => copiedReviewPost(site, link, player) ?? [])
      }
      noun="review"
      placeList={() => reviewList(holder)}
      before={(anyShown) => officialReview && anyShown && <OfficialReview review={officialReview} />}
    />
  );
};
