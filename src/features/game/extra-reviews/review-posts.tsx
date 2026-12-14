import { Calendar, Star } from '@ta-x-ui';

import { CopiedBody, GuideSiteLogo, type PlacedList, type SectionPost } from '../shared';

import styles from './styles';

import type { PlayerReview } from './imported-review';
import type { ReviewLink } from './review-site-links';
import type { ReviewSite } from './review-sites';

// The site's review list (ul.posts) in its reviews' holder (main's div.game-review-holder), made when the game has no
// reviews on TrueAchievements yet (the holder then has only its notice, which stays below it), and taken away again
// with the last review copied
export const reviewList = (holder: HTMLElement): PlacedList => {
  const existing = holder.querySelector(':scope > ul.posts');
  if (existing) {
    return { list: existing };
  }

  const made = holder.ownerDocument.createElement('ul');
  made.className = 'posts';
  holder.insertBefore(made, holder.firstChild);
  return { list: made, remove: () => made.remove() };
};

// A site's review, laid out as one of the site's own reviews (SitePost; li.review: the gamer column, then the article);
// null for a page with none. `player`: a players' reviews page's review on show (Gamertag Nation's list shows each
// player's on a page of its own)
export const copiedReviewPost = (site: ReviewSite, link: ReviewLink, player?: PlayerReview): SectionPost | null => {
  const { review, url } = link;

  if (!review || review.kind === 'not-found') {
    return null;
  }

  // The reviewer, as a TrueAchievements review shows its gamer: a staff review's author, or the player whose review is
  // on show, linking to their page on the site (the review itself is linked by its Read more, or is the copy)
  const reviewer = review.kind === 'staff' ? review : player;

  return {
    class: `review ${styles.copiedReview}`,
    gamerClass: styles.copiedReviewSite,
    logo: <GuideSiteLogo site={site.id} />,
    author: reviewer?.author || site.name,
    authorHref: reviewer?.authorHref ?? player?.href ?? url,
    // The date, and where it was imported from
    info: (
      <>
        {reviewer?.date && (
          <span class={styles.copiedReviewDate}>
            <Calendar class={styles.reviewIcon} /> {reviewer.date}
          </span>
        )}
        <span>This review was imported from {site.domain}</span>
      </>
    ),
    votes: player?.votes && {
      site: site.name,
      href: player.href,
      votes: player.votes,
      comments: { count: player.votes.comments, href: `${player.href}#comments` }
    },
    children:
      review.kind === 'staff' ? (
        <CopiedBody html={review.html} baseUrl={url} />
      ) : (
        player && (
          // A player's review as the site's list shortens it, ending with its rating as a TrueAchievements review
          // ends with its own (div.icon-rating, a star and the rating out of 5)
          <div class="body">
            <p>
              {player.text}{' '}
              <a href={player.href} target="_blank" rel="noopener noreferrer">
                Read more
              </a>
            </p>
            {player.rating && (
              <div class="icon-rating">
                <Star class={styles.reviewIcon} /> {player.rating.text.split(' / ')[0]}
              </div>
            )}
          </div>
        )
      )
  };
};
