import { counted } from '@ta-x-lib';

import { copiedHref, copiedHtml, withoutSessionId } from '../shared';

import type { CommunityRating, ImportedReview, PlayerReview, ReviewScore, ReviewSubScore } from './imported-review';

const text = (element: Element | null): string => element?.textContent.replace(/\s+/g, ' ').trim() ?? '';

// Windows-1252's bytes 0x80 to 0x9f, by the character each stands for (the five it leaves undefined stand for the
// control characters of the same number, as browsers decode them)
const windows1252 = new Map(
  '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ'
    .split('')
    .map((character, index) => [character, 0x80 + index])
);

// A character's Windows-1252 byte, or null for one that has none
const windows1252Byte = (character: string): number | null => {
  const code = character.charCodeAt(0);
  return windows1252.get(character) ?? (code >= 0xa0 && code <= 0xff ? code : null);
};

// A character's UTF-8 sequence, read as Windows-1252: its first byte (0xc2 to 0xf4), then the 1 to 3 bytes after it
// (0x80 to 0xbf), as â€™ for ’
const misEncoded = /[Â-ô][\u0080-¿€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]{1,3}/g;

// Text the site stored as UTF-8 and serves read as Windows-1252 (its older reviews: it’s shows as itâ€™s), back as
// it was written. A run is put back only when its bytes are one whole UTF-8 character, so text that's right is left
const withoutMisEncoding = (value: string): string =>
  value.replace(misEncoded, (run) => {
    // Every character in a run is one UTF-16 unit
    const bytes = run.split('').map(windows1252Byte);
    const length = bytes[0] === null ? 0 : bytes[0] >= 0xf0 ? 4 : bytes[0] >= 0xe0 ? 3 : 2;
    if (bytes.length < length || bytes.includes(null)) {
      return run;
    }

    try {
      const decoded = new TextDecoder('utf-8', { fatal: true }).decode(
        new Uint8Array(bytes.slice(0, length) as number[])
      );
      return decoded + run.slice(length);
    } catch {
      return run;
    }
  });

// A count as the site writes it (28), or 0 for none
const count = (element: Element | null): number => Number.parseInt(text(element), 10) || 0;

// A percentage as the Resero sites write it (100%)
const percentScore = (value: string): ReviewScore | null => {
  const match = value.match(/^(\d+(?:\.\d+)?)%$/);
  return match ? { text: value, share: Math.min(Number(match[1]) / 100, 1) } : null;
};

// A rating out of 5 (4.96, 2), shown with what it's out of
const fiveStarScore = (value: string): ReviewScore | null => {
  const rating = Number.parseFloat(value);
  return Number.isNaN(rating) ? null : { text: `${value.trim()} / 5`, share: Math.min(rating / 5, 1) };
};

// The months as TrueAchievements' server writes them (Sep, where the browser's en-GB writes Sept)
const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// A date as TrueAchievements writes its own reviews' (08 Nov 2011, 17 Sep 2015), from its year, month (1 to 12) and
// day; or null for no such date
const taDate = (year: number, month: number, day: number): string | null => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? `${String(day).padStart(2, '0')} ${shortMonths[month - 1]} ${year}`
    : null;
};

const months = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
];

// A Resero Network date (November 18, 2026) as TrueAchievements writes its own, or as the site wrote it
const reseroDate = (value: string): string => {
  const [, month = '', day = '', year = ''] = value.match(/^(\w+) (\d{1,2}), (\d{4})$/) ?? [];
  return taDate(Number(year), months.indexOf(month.toLowerCase()) + 1, Number(day)) ?? value;
};

// A Resero Network page's community rating, in its side column: whole stars filled out of ten, and how many rated
// the game. None for a game nobody has rated
const reseroCommunityRating = (reviewDocument: Document): CommunityRating | undefined => {
  const section = [...reviewDocument.querySelectorAll('.sidebar__section')].find(
    (candidate) => text(candidate.querySelector('.sidebar__header h4')) === 'Community rating'
  );
  const stars = [...(section?.querySelectorAll('.star-rating-static svg') ?? [])];
  const filled = stars.filter((star) => star.classList.contains('icon-star')).length;
  const ratings = Number.parseInt(text(section?.querySelector('.stat__descr') ?? null).replace(/\D/g, ''), 10) || 0;

  return stars.length && ratings
    ? { score: { text: `${filled} / ${stars.length}`, share: filled / stars.length }, ratings }
    : undefined;
};

// A Resero Network (XboxAchievements, PlaystationTrophies) review page: the staff review, or its 404 page (a game with
// no review, or at another address). Null for neither, as Cloudflare's check shows at the same address: the page is read
// once the browser passes it
export const getReseroReview = (reviewDocument: Document, reviewUrl: string): ImportedReview | null => {
  const readAt = Date.now();
  const post = reviewDocument.querySelector('div.post');

  if (!post) {
    return reviewDocument.querySelector('section.section .bg-default') ? { kind: 'not-found', readAt } : null;
  }

  const body = post.querySelector('.post__text .list__descr');
  // An old review has no score box: its score is only in the side column's header, linking to the review
  const score =
    percentScore(text(post.querySelector('.widget__rating span'))) ??
    percentScore(text(reviewDocument.querySelector('.screen__text a.link')));

  const author = post.querySelector('.post__user a');

  return {
    kind: 'staff',
    author: text(author),
    // The author's page on the site, or the review where it has none
    authorHref: copiedHref(author, reviewUrl, reviewUrl),
    date: reseroDate(text(post.querySelector('.post__date'))),
    verdict: text(post.querySelector('.widget__descr')),
    score,
    community: reseroCommunityRating(reviewDocument),
    subScores: [...post.querySelectorAll('.progress-listing__item')].flatMap((item) => {
      const itemScore = percentScore(text(item.querySelector('.progress-listing__val')));
      return itemScore
        ? [
            {
              label: text(item.querySelector('.progress-listing__title')),
              score: itemScore,
              text: text(item.querySelector('.progress-listing__descr'))
            }
          ]
        : [];
    }),
    html: body ? copiedHtml(body, reviewUrl) : '',
    readAt
  };
};

// The dates on a Gamertag Nation page (05-27-2008 03:11 PM), each as TrueAchievements writes its own (27 May 2008).
// The site writes them in the order the reader picks (12-31, 31-12 or year first), the same across the page, and
// month first for a reader who isn't signed in. A year-first date says its order itself; a day or month above 12
// settles the order for the whole page. A date whose order can't be told is left as the site wrote it
const gamertagNationDates = (values: string[], signedOut: boolean): string[] => {
  const parts = values.map(
    (value) =>
      value
        .match(/^(\d{1,2})-(\d{1,2})-(\d{4})\b/)
        ?.slice(1)
        .map(Number) ?? null
  );
  const dayFirst = parts.some((part) => part && part[0] > 12)
    ? true
    : parts.some((part) => part && part[1] > 12) || signedOut
      ? false
      : null;

  return values.map((value, index) => {
    const yearFirst = value
      .match(/^(\d{4})-(\d{1,2})-(\d{1,2})\b/)
      ?.slice(1)
      .map(Number);
    if (yearFirst) {
      return taDate(yearFirst[0], yearFirst[1], yearFirst[2]) ?? value;
    }

    const part = parts[index];
    if (!part || dayFirst === null) {
      return value;
    }

    const [day, month] = dayFirst ? [part[0], part[1]] : [part[1], part[0]];
    return taDate(part[2], month, day) ?? value;
  });
};

// A Gamertag Nation game's reviews page: its players' average and reviews (none for a game nobody has reviewed), or its
// message for a game it doesn't know. Null for a page that's neither (Cloudflare's check). The page sets a <base> at
// the site root, which its relative links resolve against
export const getGamertagNationReviews = (reviewDocument: Document, reviewUrl: string): ImportedReview | null => {
  // A filtered list (its Ratings view, which the site's average links to, or a sort by friends) isn't the game's
  // reviews, and would take their place, as a page is kept under its address without its query
  if (URL.parse(reviewUrl)?.searchParams.has('filter')) {
    return null;
  }

  const readAt = Date.now();
  const average = reviewDocument.querySelector('#game-rating-average');

  // Some new games nobody has rated have no average on their page (others read 0.00), only its No reviews found
  if (!average && !reviewDocument.querySelector('.content .no-results')) {
    return reviewDocument.querySelector('.content') ? { kind: 'not-found', readAt } : null;
  }

  const baseUrl = reviewDocument.querySelector('base')?.getAttribute('href') ?? reviewUrl;
  // A review has its title linking to it; a rating alone has none
  const shown = [...reviewDocument.querySelectorAll('#user-feed-list .review-detail')].filter((review) =>
    review.querySelector('strong > a')
  );
  // Signed out, the vote buttons are turned off, asking the reader to sign in
  const dates = gamertagNationDates(
    shown.map((review) => text(review.querySelector('.user-feed-date a'))),
    reviewDocument.querySelector('.review-actions-up.disabled') !== null
  );

  return {
    kind: 'players',
    average: fiveStarScore(text(average)),
    ratings: Number.parseInt(text(reviewDocument.querySelector('#game-rating-votes')), 10) || 0,
    // The breakdown beside the average: a row per star rating, 5 down to 1, each with its share of the ratings
    breakdown: [...reviewDocument.querySelectorAll('.content .row-ratings-overview table tr')].flatMap(
      (row): ReviewSubScore[] => {
        const stars = row.querySelector('div.stars')?.className.match(/\bstars-(\d)\b/)?.[1];
        const share = percentScore(`${row.querySelector('.progress-bar')?.getAttribute('aria-valuenow') ?? ''}%`);
        return stars && share ? [{ label: counted(Number(stars), 'star'), score: share }] : [];
      }
    ),
    reviews: shown.map((review, index): PlayerReview => {
      const link = review.querySelector('strong > a');
      const author = review.querySelector('.review-user a');
      const stars = review.querySelector('span.stars')?.className.match(/\bstars-(\d)\b/)?.[1];

      return {
        author: text(author),
        // The player's profile on the site, or the review where it has none
        authorHref: withoutSessionId(copiedHref(author, baseUrl, reviewUrl)),
        date: dates[index],
        rating: stars ? fiveStarScore(stars) : null,
        text: withoutMisEncoding(text(review.querySelector('.review-body'))),
        // The whole review
        href: withoutSessionId(copiedHref(link, baseUrl, reviewUrl)),
        // Its vote buttons, and its comments' link (after its date, only once it has comments)
        votes: review.querySelector('.review-actions')
          ? {
              up: count(review.querySelector('.review-actions-up .count')),
              down: count(review.querySelector('.review-actions-down .count')),
              comments: count(review.querySelector('.user-feed-comment'))
            }
          : undefined
      };
    }),
    readAt
  };
};
