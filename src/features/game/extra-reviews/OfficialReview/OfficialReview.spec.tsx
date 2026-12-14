import { accessibilityViolations, find, mountInPage, setHtml } from '@ta-x-test';
import { hideClass } from '@ta-x-ui';

import styles from '../styles';

import { OfficialReview } from './OfficialReview';
import { readOfficialReview, type SiteOfficialReview } from './read-official-review';

describe('game/extra-reviews/OfficialReview', () => {
  // The official review read from the page, which must read one
  const read = (holder: HTMLElement): SiteOfficialReview => {
    const review = readOfficialReview(holder);
    if (!review) {
      throw new Error('read nothing');
    }
    return review;
  };

  // Styled as on the live page (the site's CSS and ours) with `styles`
  const adventureTime = (styles = false): HTMLElement => {
    setHtml('@ta-x-test-views/game-reviews/adventure-time-official-review-only.html', {
      url: 'https://www.trueachievements.com/game/Adventure-Time-Explore-the-Dungeon-Because-IDK/reviews',
      styles
    });
    return find('main .game-review-holder');
  };

  describe('readOfficialReview', () => {
    test("should read an older review's closing paragraph, before its reviewer's note, and its own page", () => {
      const holder = adventureTime();

      expect(readOfficialReview(holder)).toEqual({
        article: find('main .game-review-holder > article.newsitem'),
        summary: expect.stringMatching(/^Ullamco, quis qui anim qui-enim Cupidatat Nisi.*"aliquip qui laboris"\.$/),
        score: undefined,
        href: '/n15625/ta-review-adventure-time-etdbidk'
      });
    });

    test("should read a newer review's Summary and its ring, leaving out the reviewer's note", () => {
      setHtml('@ta-x-test-views/news-article/review-with-summary.html', {
        url: 'https://www.trueachievements.com/news/grand-theft-auto-6-review'
      });

      const review = read(find('main'));

      expect(review.summary).toMatch(/^Et est enim aute 13 magna.*tempor sunt qui minim\..*anim in qui incididunt\.$/);
      expect(review.score).toEqual({ text: '10 / 10', share: 1 });
      // On its own page the Comments button isn't a link
      expect(review.href).toBeUndefined();
    });

    test("should read the share of a ring that isn't full from its dash", () => {
      setHtml('@ta-x-test-views/news-article/review-with-summary.html', {
        url: 'https://www.trueachievements.com/news/grand-theft-auto-6-review'
      });
      // A 5 / 10 review's ring: its dash half drawn
      find('main .review-score circle:nth-of-type(2)').setAttribute('stroke-dashoffset', '125.6637');

      expect(read(find('main')).score?.share).toBe(0.5);
    });

    test('should read nothing where the main column has no official review', () => {
      setHtml('@ta-x-test-views/game-reviews/thor-no-reviews.html', {
        url: 'https://www.trueachievements.com/game/Thor-God-of-Thunder/reviews'
      });

      expect(readOfficialReview(find('main .game-review-holder'))).toBeUndefined();
    });
  });

  test("should draw the side column's Official Site Review, hiding the full review until it unmounts", () => {
    const holder = adventureTime();
    const review = read(holder);
    const before = holder.innerHTML;

    const { container, root } = mountInPage(<OfficialReview review={review} />);
    const section = find('section', container);

    expect(section.className).toBe(`red news ${styles.officialReview}`);
    expect(find(':scope > div', section).textContent).toBe('Official Site Review');
    expect(find(':scope > article', section).firstChild).toHaveProperty('textContent', review.summary);
    expect(section.querySelector('.review-score')).toBeNull();
    expect([find('a.base-button', section).getAttribute('href'), find('a.base-button', section).textContent]).toEqual([
      '/n15625/ta-review-adventure-time-etdbidk',
      'Read full review'
    ]);
    expect(review.article.classList).toContain(hideClass);

    root.unmount();
    expect(holder.innerHTML).toBe(before);
  });

  test('should pass the accessibility checks as drawn, styled as on the site', async () => {
    const review = read(adventureTime(true));

    const { container } = mountInPage(<OfficialReview review={review} />);

    expect(await accessibilityViolations(find('section', container))).toEqual([]);
  });

  test("should show a newer review's ring, and no link where it has none", () => {
    setHtml('@ta-x-test-views/news-article/review-with-summary.html', {
      url: 'https://www.trueachievements.com/news/grand-theft-auto-6-review'
    });
    const review = read(find('main'));

    const { container } = mountInPage(<OfficialReview review={review} />);

    expect(find('section .review-score svg > text', container).textContent).toBe('10 / 10');
    expect(container.querySelector('a.base-button')).toBeNull();
  });
});
