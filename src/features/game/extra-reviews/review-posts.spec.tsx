import { find, mountInPage, required, setHtml } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { guideSitesStyles, SitePosts, useShownPosts } from '../shared';

import type { GuideSiteId } from '../shared';

import { readReviewFixture } from './extra-reviews.spec-helpers';
import { copiedReviewPost, reviewList } from './review-posts';
import { reviewSites, type ReviewSite } from './review-sites';
import styles from './styles';

import type { PlayerReview } from './imported-review';
import type { ReviewLink } from './review-site-links';

describe('game/extra-reviews/review-posts', () => {
  // A site's review as the section shows it (SiteSection draws it through these): at the top of the site's list in the
  // reviews' holder, with the site's pagination when it has several. `players`: a players' reviews page's, one a page
  const ReviewPosts = ({
    site,
    link,
    holder,
    players = []
  }: {
    site: ReviewSite;
    link: ReviewLink;
    holder: HTMLElement;
    players?: PlayerReview[];
  }) => {
    const posts =
      players.length > 0
        ? players.map((player) => copiedReviewPost(site, link, player))
        : [copiedReviewPost(site, link)];

    return (
      <SitePosts
        sites={[{ id: site.id, label: site.label, posts: posts.flatMap((post) => post ?? []) }]}
        noun="review"
        placeList={() => reviewList(holder)}
        shownPosts={useShownPosts()}
      />
    );
  };

  const site = (id: GuideSiteId) => required(reviewSites.find((candidate) => candidate.id === id));
  const xboxGta6 = 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/';
  const gtnGears = 'https://www.gamertagnation.com/game/gears-of-war/reviews/';

  // A game's Reviews tab (its page under test/html/game-reviews), and its reviews' holder
  const reviewsTab = (fixture: string): HTMLElement => {
    setHtml(`@ta-x-test-views/game-reviews/${fixture}.html`);
    return find('main .game-review-holder');
  };
  const copied = (): HTMLElement => find(`li.${styles.copiedReview}`);
  // The gamer column's lines under the reviewer
  const lines = (): string[] =>
    [...copied().querySelectorAll('.gamer > .info > span')].map((line) => line.textContent.trim());

  test("should copy a staff review to the top of the site's list, its author linking to their page on the site", () => {
    const holder = reviewsTab('gta-vi-official-and-user-review');
    // The site's own list, as it was
    const siteReviews = [...find('ul.posts', holder).children];

    mountInPage(
      <ReviewPosts
        site={site('xbox-achievements')}
        link={{
          url: xboxGta6,
          review: readReviewFixture('xbox-achievements-review/gta-6', xboxGta6),
          importing: false
        }}
        holder={holder}
      />
    );

    expect([...find('ul.posts', holder).children]).toEqual([copied(), ...siteReviews]);
    expect(copied().className).toBe(`review ${styles.copiedReview}`);
    expect(find(`.gamer > svg.${guideSitesStyles.xboxAchievementsIcon}`, copied()).tagName).toBe('svg');
    const author = find('.gamer > a', copied());
    expect([author.textContent, author.getAttribute('href')]).toEqual([
      'Dan Webb',
      'https://www.xboxachievements.com/author/dan-webb/'
    ]);
    expect(lines()).toEqual(['18 Nov 2026', 'This review was imported from XboxAchievements.com']);
    // No votes and no pagination: no top bar
    expect(copied().querySelector(':scope > article > .info')).toBeNull();
    expect(find('article .body', copied()).querySelectorAll('p')).toHaveLength(4);
  });

  describe("should show the site's name, linking to the review, where its page names no one", () => {
    const unnamed = { author: '', authorHref: undefined };
    const shown = (): (string | null)[] => {
      const name = find('.gamer > a', copied());
      return [name.textContent, name.getAttribute('href')];
    };

    test('a staff review', () => {
      const read = readReviewFixture('xbox-achievements-review/gta-6', xboxGta6);
      mountInPage(
        <ReviewPosts
          site={site('xbox-achievements')}
          link={{ url: xboxGta6, review: { ...read, ...unnamed }, importing: false }}
          holder={reviewsTab('thor-no-reviews')}
        />
      );

      expect(shown()).toEqual(['XboxAchievements', xboxGta6]);
    });

    test("a player's review", () => {
      const read = readReviewFixture('gamertag-nation-reviews/gears-of-war', gtnGears);
      if (read.kind !== 'players') {
        throw new Error('gears-of-war read no players');
      }
      const [player] = read.reviews;
      mountInPage(
        <ReviewPosts
          site={site('gamertag-nation')}
          link={{ url: gtnGears, review: read, importing: false }}
          holder={reviewsTab('thor-no-reviews')}
          players={[{ ...player, ...unnamed }]}
        />
      );

      expect(shown()).toEqual(['Gamertag Nation', 'https://www.gamertagnation.com/review.php?r=20']);
    });
  });

  test("should show a player's review, its votes and comments, and the site's pagination after them", () => {
    const holder = reviewsTab('thor-no-reviews');
    const read = readReviewFixture('gamertag-nation-reviews/gears-of-war', gtnGears);
    if (read.kind !== 'players') {
      throw new Error('gears-of-war read no players');
    }
    const [player] = read.reviews;
    expect(read.reviews.length).toBeGreaterThan(1);

    mountInPage(
      <ReviewPosts
        site={site('gamertag-nation')}
        link={{ url: gtnGears, review: read, importing: false }}
        holder={holder}
        players={read.reviews}
      />
    );

    const author = find('.gamer > a', copied());
    expect([author.textContent, author.getAttribute('href')]).toEqual([
      'Blank Planet',
      'https://www.gamertagnation.com/member/blank-planet'
    ]);
    expect(lines()).toEqual(['27 May 2008', 'This review was imported from GamertagNation.com']);
    expect(
      [...find(':scope > article > .info', copied()).children].map(
        (part) => `${part.tagName.toLowerCase()}.${part.className}:${part.textContent.trim()}`
      )
    ).toEqual(['a.pos:28', 'a.neg:1', 'a.cmt:3', expect.stringMatching(/^ul\.pagination:/)]);
    // The text, shortened as the site's list shortens it, linking to the whole review; then the rating
    const body = find('article .body', copied());
    expect(find('p', body).textContent).toMatch(/^Qui veniam in 2006 .* Read more$/);
    expect(find('p > a', body).getAttribute('href')).toBe(player.href);
    expect(find('.icon-rating', body).textContent.trim()).toBe('4');
  });

  test("should make the site's list on a game with no reviews yet, and give the holder back exactly when it goes", async () => {
    const holder = reviewsTab('thor-no-reviews');
    const before = holder.innerHTML;

    const { root } = mountInPage(
      <ReviewPosts
        site={site('xbox-achievements')}
        link={{
          url: xboxGta6,
          review: readReviewFixture('xbox-achievements-review/gta-6', xboxGta6),
          importing: false
        }}
        holder={holder}
      />
    );
    // The list made above the site's notice, with the copy in it
    expect(holder.firstElementChild).toBe(find('ul.posts', holder));
    expect([...find('ul.posts', holder).children]).toEqual([copied()]);

    await act(() => root.unmount());

    expect(holder.innerHTML).toBe(before);
  });
});
