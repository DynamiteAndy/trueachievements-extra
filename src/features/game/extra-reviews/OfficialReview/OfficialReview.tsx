import { addClasses } from '@ta-x-page';
import { hideClass, Section } from '@ta-x-ui';
import { useLayoutEffect } from 'preact/hooks';

import { ReviewScore } from '../ReviewScore';
import styles from '../styles';

import type { SiteOfficialReview } from './read-official-review';

// The site's official review as its side column's Official Site Review (section.red.news: the summary, the ring and a
// link to the review), for a game whose official review the site shows in full in the main column, as it does while
// the game has no user reviews. Shown while a review is copied: the main column then lists that review, as on a game
// with no reviews, and the full official review is hidden until this unmounts
export const OfficialReview = ({ review }: { review: SiteOfficialReview }) => {
  useLayoutEffect(() => addClasses(review.article, hideClass), [review]);

  return (
    <Section colour="red" class={`news ${styles.officialReview}`} title="Official Site Review">
      {review.summary}
      {review.score && <ReviewScore score={review.score} />}
      {review.href && (
        <a href={review.href} class="base-button">
          Read full review
        </a>
      )}
    </Section>
  );
};
