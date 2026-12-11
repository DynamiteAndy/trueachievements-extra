import { Calendar, Star } from '@ta-x-ui';
import { createPortal } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';

import { CopiedBody, GuideSiteLogo, SitePagination, SiteVotes, type SitePaginationProps } from '../../shared';
import styles from '../styles';

import type { PlayerReview } from '../imported-review';
import type { ReviewLink } from '../review-site-links';
import type { ReviewSite } from '../review-sites';

interface CopiedReviewProps {
  site: ReviewSite;
  link: ReviewLink;
  // The site's reviews' holder (main's div.game-review-holder)
  holder: HTMLElement;
  // A players' reviews page's review on show (Gamertag Nation's list shows each player's on a page of its own)
  player?: PlayerReview;
  // Where this review is among the site's copied reviews, when it has several
  pagination?: Omit<SitePaginationProps, 'noun'>;
}

// The site's review list (ul.posts), made when the game has no reviews on TrueAchievements yet (the holder then has
// only its notice, which stays below it), and taken away again with the review
const useReviewList = (holder: HTMLElement): HTMLElement => {
  const [list] = useState(() => {
    const existing = holder.querySelector<HTMLElement>(':scope > ul.posts');
    if (existing) {
      return { element: existing, made: false };
    }

    const made = holder.ownerDocument.createElement('ul');
    made.className = 'posts';
    return { element: made, made: true };
  });

  useLayoutEffect(() => {
    if (!list.made) {
      return undefined;
    }

    holder.insertBefore(list.element, holder.firstChild);
    return () => list.element.remove();
  }, [holder, list]);

  return list.element;
};

// The copied review's li, at the top of the site's list; taken out again by what it returns. Its own function, as lint
// won't have a hook's state written to
const placeItem = (item: HTMLElement, list: HTMLElement): (() => void) => {
  item.className = `review ${styles.copiedReview}`;
  list.insertBefore(item, list.firstChild);
  return () => item.remove();
};

// A site's review copied into the main column, laid out as one of the site's own reviews (li.review: the gamer column,
// then the article), at the top of the site's list; one at a time, with the site's pagination when it has several. A
// controller of the site's list: its own li goes in, and comes out again (with the list, if it made it) when it unmounts
export const CopiedReview = ({ site, link, player, holder, pagination }: CopiedReviewProps) => {
  const list = useReviewList(holder);
  const [item] = useState(() => holder.ownerDocument.createElement('li'));
  const { review, url } = link;

  useLayoutEffect(() => placeItem(item, list), [list, item]);

  if (!review || review.kind === 'not-found') {
    return null;
  }

  // The reviewer, as a TrueAchievements review shows its gamer: a staff review's author, or the player whose review is
  // on show, linking to their page on the site (the review itself is linked by its Read more, or is the copy)
  const reviewer = review.kind === 'staff' ? review : player;
  const author = reviewer?.author || site.name;
  const authorHref = reviewer?.authorHref ?? player?.href ?? url;

  // The gamer column as a TrueAchievements review's: the site's logo for an avatar, the reviewer, then the date and
  // where it was imported from
  return createPortal(
    <>
      <div class={`gamer ${styles.copiedReviewSite}`}>
        <GuideSiteLogo site={site.id} />
        <a href={authorHref} target="_blank" rel="noopener noreferrer">
          {author}
        </a>
        <div class="info">
          {reviewer?.date && (
            <span class={styles.copiedReviewDate}>
              <Calendar class={styles.reviewIcon} /> {reviewer.date}
            </span>
          )}
          <span>This review was imported from {site.domain}</span>
        </div>
      </div>
      <article>
        {/* The post's top bar, with its line under it, only for a player's votes or a site's pagination */}
        {(player?.votes || pagination) && (
          <div class="info">
            {player?.votes && (
              <SiteVotes
                site={site.name}
                href={player.href}
                votes={player.votes}
                comments={{ count: player.votes.comments, href: `${player.href}#comments` }}
              />
            )}
            {pagination && <SitePagination {...pagination} noun="review" />}
          </div>
        )}
        {review.kind === 'staff' ? (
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
        )}
      </article>
    </>,
    item
  );
};
