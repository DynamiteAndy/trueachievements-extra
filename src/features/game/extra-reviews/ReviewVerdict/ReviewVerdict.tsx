import { ReviewScore } from '../ReviewScore';
import { ScoreBars } from '../ScoreBars';
import styles from '../styles';

import type { ReviewLink } from '../review-site-links';
import type { ReviewSite } from '../review-sites';

interface ReviewVerdictProps {
  site: ReviewSite;
  // The site's review page whose verdict shows: the copied review on show, or else the first page read
  link: ReviewLink;
}

// A site's verdict on the game, at the top of its tab: the staff review's verdict and scores, or the players' average
// (or that nobody has rated it yet); or that the site has no review there
export const ReviewVerdict = ({ site, link }: ReviewVerdictProps) => {
  const { review, url } = link;

  if (!review) {
    return null;
  }

  if (review.kind === 'not-found') {
    return (
      <div class={styles.extraReviewsVerdict}>
        <p>
          {site.domain} has no review at{' '}
          <a href={url} target="_blank" rel="noopener noreferrer">
            this page
          </a>
          . If the game has another address there, change the link below.
        </p>
      </div>
    );
  }

  return (
    <div class={styles.extraReviewsVerdict}>
      {review.kind === 'staff' ? (
        <>
          {review.verdict && <p>{review.verdict}</p>}
          {(review.score || review.community) && (
            // The staff's score, and the site's members' beside it, each named once both show
            <div class={styles.reviewScores}>
              {review.score && (
                <div class={styles.reviewScore}>
                  <ReviewScore score={review.score} />
                  {review.community && <span>Staff</span>}
                </div>
              )}
              {review.community && (
                <div class={styles.reviewScore}>
                  <ReviewScore score={review.community.score} />
                  <span>Community</span>
                  <span class="small">
                    based on {review.community.ratings.toLocaleString('en-GB')}{' '}
                    {review.community.ratings === 1 ? 'rating' : 'ratings'}
                  </span>
                </div>
              )}
            </div>
          )}
          {review.subScores.length !== 0 && <ScoreBars subScores={review.subScores} />}
        </>
      ) : review.ratings === 0 ? (
        // A game nobody has rated: the site's 0.00 average isn't a score, so no ring
        <p>
          No one has rated or reviewed it on{' '}
          <a href={url} target="_blank" rel="noopener noreferrer">
            {site.domain}
          </a>{' '}
          yet.
        </p>
      ) : (
        <>
          {review.average && (
            <div class={styles.reviewScores}>
              <ReviewScore score={review.average} />
            </div>
          )}
          <p>
            {review.ratings === 1 ? 'Based on 1 rating' : `Based on ${review.ratings} ratings`},{' '}
            {review.reviews.length === 1 ? '1 review' : `${review.reviews.length} reviews`}.
          </p>
          {review.breakdown && review.breakdown.length !== 0 && <ScoreBars subScores={review.breakdown} />}
        </>
      )}
      {review.kind === 'players' && review.ratings !== 0 && review.reviews.length === 0 && (
        <p class="small">
          No one has written a review on{' '}
          <a href={url} target="_blank" rel="noopener noreferrer">
            {site.domain}
          </a>{' '}
          yet.
        </p>
      )}
    </div>
  );
};
