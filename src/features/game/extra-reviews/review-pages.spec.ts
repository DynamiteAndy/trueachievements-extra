import { find, readFixtureDocument, required, useFakeTimers } from '@ta-x-test';

import { getGamertagNationReviews, getReseroReview } from './review-pages';

describe('game/extra-reviews/review-pages', () => {
  const now = new Date('2026-11-29T12:00:00Z');

  beforeEach(() => {
    useFakeTimers({ toFake: ['Date'], now });
  });

  describe('getReseroReview', () => {
    const gta6 = 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/';

    test("should read XboxAchievements' staff review: its author, date, verdict, scores and text", () => {
      const review = getReseroReview(readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gta-6.html'), gta6);

      expect(review).toEqual({
        kind: 'staff',
        author: 'Dan Webb',
        authorHref: 'https://www.xboxachievements.com/author/dan-webb/',
        // As TrueAchievements writes its own dates
        date: '18 Nov 2026',
        verdict:
          'Proident qui amet et magna. QUI ET ut ipsum a exercitation incididunt, est a non pariatur fugiat est sunt tempor. Qui voluptate et tempor ut cupidatat adipiscing, est qui aliquip fugiat in Nostrud, enim qui incididunt est dolore dolore, irure et est in qui quis consectetur veniam esse aliqua et aute in a irure anim.',
        score: { text: '100%', share: 1 },
        subScores: [
          {
            label: 'Audio',
            score: { text: '100%', share: 1 },
            text: "Proident qui fugiat quis aute enim qui sit in proident lorem in est-veniam, qui QUI ET velit aute et a non magna. Qui magna in qui sunt minim ut exercitation, est qui ipsum mollit ut, esse magna, et lorem enim qui quis in qui quis. Enim, et proident qui qui quis voluptate in velit proident est proident mollit in qui fugiat' commodo."
          },
          {
            label: 'Visuals',
            score: { text: '100%', share: 1 },
            text: 'Consectetur QUI Anim sint, et qui do lorem et aute amet aute. Officia nisi a incididunt occaecat in qui sint-veniam nostrud in Sint Quis, et qui est incididunt non qui consequat in Lorem Veniam Deserunt Amet. Nisi a occaecat aliquip anim, enim qui irure et qui velit.'
          },
          {
            label: 'Playability',
            score: { text: '100%', share: 1 },
            text: 'QUI qui culpa esse amet aute. Qui proident ut a non aliquip, qui laboris pariatur ut a aliqua in QUI EX est QUI V, est qui excepteur proident qui quis tempor et et a non magna. Duis et et pariatur occaecat? Sed incididunt qui do aute non sit.'
          },
          {
            label: 'Delivery',
            score: { text: '100%', share: 1 },
            text: 'QUI ET est sunt cillum est in qui anim adipiscing sunt tempor in irure anim commodo, qui quis in qui est veniam est est-consequat. Laborum, nisi qui pariatur in dolore incididunt aute anim QUI ET a exercitation dolore. Nisi incididunt aliquip, est ut a veniam, adipiscing ipsum est laboris. QUI ET ut non qui non pariatur in sunt-tempor.'
          },
          { label: 'Achievements', score: { text: '5%', share: 0.05 }, text: 'SIT' }
        ],
        html: expect.any(String),
        readAt: now.getTime()
      });
    });

    test('should read the community rating in the side column, as its stars filled out of all of them', () => {
      const review = getReseroReview(
        readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gears-of-war.html'),
        'https://www.xboxachievements.com/game/gears-of-war/review/'
      );

      expect(review?.kind === 'staff' && [review.community, review.author, review.date]).toEqual([
        { score: { text: '9 / 10', share: 0.9 }, ratings: 4455 },
        'Joe Johnson',
        '01 Jul 2007'
      ]);
    });

    test('should read no community rating from a page without one', () => {
      const review = required(
        getReseroReview(readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gta-6.html'), gta6)
      );

      expect(review.kind === 'staff' && review.community).toBeUndefined();
    });

    test("should keep the review's text and screenshot, and make its video the site's own lazy video", () => {
      const review = getReseroReview(readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gta-6.html'), gta6);
      const body = new DOMParser().parseFromString(review?.kind === 'staff' ? review.html : '', 'text/html').body;

      expect(body.querySelectorAll('p')).toHaveLength(4);
      expect([...body.querySelectorAll('img')].map((image) => image.getAttribute('src'))).toEqual([
        'https://img.xboxachievements.com/images/monthly_2026_11/screenshots/10688/med_gta_6_jason_and_lucia_03_9e87787b-07d7-4563-9e4f-ebd700e74942.jpg'
      ]);
      expect(body.querySelector('iframe')).toBeNull();
      expect(body.querySelector('div.lazyYT')?.outerHTML).toBe(
        '<div class="lazyYT" data-youtube-id="cW4gGu7Xdu0"></div>'
      );
      // The author's picture and the date are the post's header, not its text
      expect(body.textContent).not.toContain('Dan Webb');
    });

    test("should read PlaystationTrophies' copy of a review, with its Trophies score", () => {
      const review = getReseroReview(
        readFixtureDocument('@ta-x-test-views/playstation-trophies-review/gta-6.html'),
        'https://www.playstationtrophies.org/game/grand-theft-auto-6/review/'
      );

      expect(review?.kind === 'staff' && review.subScores.map(({ label, score }) => [label, score.text])).toEqual([
        ['Audio', '100%'],
        ['Visuals', '100%'],
        ['Playability', '100%'],
        ['Delivery', '100%'],
        ['Trophies', '10%']
      ]);
    });

    test("should read an old review's score from the page's header, as it has no score box", () => {
      const review = getReseroReview(
        readFixtureDocument('@ta-x-test-views/playstation-trophies-review/adventure-time.html'),
        'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/'
      );

      expect(review).toEqual(
        expect.objectContaining({ kind: 'staff', verdict: '', score: { text: '40%', share: 0.4 }, subScores: [] })
      );
    });

    test('should say there is no review on the 404 page', () => {
      expect(
        getReseroReview(
          readFixtureDocument('@ta-x-test-views/xbox-achievements-review/not-found.html'),
          'https://www.xboxachievements.com/game/outlast/review/'
        )
      ).toEqual({ kind: 'not-found', readAt: now.getTime() });
    });

    test("should read nothing from Cloudflare's check, which shows at the same address", () => {
      expect(
        getReseroReview(
          readFixtureDocument('@ta-x-test-views/playstation-trophies-guide/cloudflare-check.html'),
          'https://www.playstationtrophies.org/game/outlast/review/'
        )
      ).toBeNull();
    });
  });

  describe('getGamertagNationReviews', () => {
    const gtaVi = 'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews';

    test("should read the players' average, how many rated the game, the ratings breakdown, and each review, linking to the whole review", () => {
      expect(
        getGamertagNationReviews(readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/gta-vi.html'), gtaVi)
      ).toEqual({
        kind: 'players',
        average: { text: '4.96 / 5', share: 0.992 },
        ratings: 12,
        breakdown: [
          { label: '5 stars', score: { text: '84%', share: 0.84 } },
          { label: '4 stars', score: { text: '9%', share: 0.09 } },
          { label: '3 stars', score: { text: '0%', share: 0 } },
          { label: '2 stars', score: { text: '9%', share: 0.09 } },
          { label: '1 star', score: { text: '0%', share: 0 } }
        ],
        reviews: [
          {
            author: 'dav1dpri0r',
            authorHref: 'https://www.gamertagnation.com/member/dav1dpri0r',
            // Month first, as the 26 shows; as TrueAchievements writes its own dates
            date: '26 Nov 2026',
            rating: { text: '2 / 5', share: 0.4 },
            text: expect.stringMatching(
              /^Occaecat et aute et qui enim et nisi\. .* 16 minim in est Qui officia\.\.\.$/
            ),
            href: 'https://www.gamertagnation.com/review.php?r=1272'
          }
        ],
        readAt: now.getTime()
      });
    });

    test('should put back the text of an older review the site serves mis-encoded (itâ€™s for it’s)', () => {
      const read = getGamertagNationReviews(
        readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/gears-of-war.html'),
        'https://www.gamertagnation.com/game/gears-of-war/reviews'
      );

      // The fixture's mis-encoded quotes (â€™, â€œ, â€) come back as ’, “ and ”, none left as they were
      expect(read?.kind === 'players' && read.reviews[0].text).toMatch(
        /^(?!.*â€)Qui veniam in 2006 .* et’s ipsum .* Qui “A” labore ut esse est anim consectetur\.\.\.$/
      );
    });

    test("should read each review's votes and comments (none for a review without its comments' link)", () => {
      const read = getGamertagNationReviews(
        readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/gears-of-war.html'),
        'https://www.gamertagnation.com/game/gears-of-war/reviews'
      );

      expect(read?.kind === 'players' && read.reviews.map(({ author, votes }) => ({ author, votes }))).toEqual([
        { author: 'Blank Planet', votes: { up: 28, down: 1, comments: 3 } },
        { author: 'BamaSlama08', votes: { up: 16, down: 14, comments: 0 } },
        { author: 'MadVirus', votes: { up: 2, down: 0, comments: 0 } }
      ]);
    });

    describe('its dates, in the order the reader picked on the site, as TrueAchievements writes its own', () => {
      // Gears of War's three reviews, signed out: 05-27-2008, 02-02-2014 and 02-03-2026, month first (the 27 says so),
      // each with a time after it
      // The same reviews signed in, in this reader's order: 27-05-2008 15:11, 02-02-2014 01:45 and 03-02-2026 03:45
      const signedIn = 'gears-of-war-signed-in.html';
      const gearsDates = (
        change: (page: Document) => void = () => undefined,
        fixture = 'gears-of-war.html'
      ): string[] => {
        const page = readFixtureDocument(`@ta-x-test-views/gamertag-nation-reviews/${fixture}`);
        change(page);
        const read = getGamertagNationReviews(page, 'https://www.gamertagnation.com/game/gears-of-war/reviews');
        return read?.kind === 'players' ? read.reviews.map(({ date }) => date) : [];
      };
      const dateLinks = (page: Document): Element[] => [...page.querySelectorAll('.user-feed-date a.permalink')];
      // A reader who picked another order sees every date on the page in it (31-12-2026 15:11, as signed in)
      const writeDates = (page: Document, dates: string[]): void =>
        dateLinks(page).forEach((link, index) => {
          link.textContent = dates[index];
        });

      test('should take the order from a date that shows it, for every date on the page', () => {
        expect(gearsDates()).toEqual(['27 May 2008', '02 Feb 2014', '03 Feb 2026']);
      });

      test("should take month first for a reader who isn't signed in, where no date shows the order", () => {
        expect(gearsDates((page) => dateLinks(page)[0].closest('li.review-row')?.remove())).toEqual([
          '02 Feb 2014',
          '03 Feb 2026'
        ]);
      });

      test("should leave the dates as the site wrote them for a signed-in reader whose order can't be told", () => {
        expect(gearsDates((page) => dateLinks(page)[0].closest('li.review-row')?.remove(), signedIn)).toEqual([
          '02-02-2014 01:45',
          '03-02-2026 03:45'
        ]);
      });

      test('should read day first where a date shows it', () => {
        expect(gearsDates(undefined, signedIn)).toEqual(['27 May 2008', '02 Feb 2014', '03 Feb 2026']);
      });

      test('should read year first', () => {
        expect(
          gearsDates((page) => writeDates(page, ['2008-05-27 15:11', '2014-02-02 01:45', '2026-03-02 03:45']))
        ).toEqual(['27 May 2008', '02 Feb 2014', '02 Mar 2026']);
      });

      // As TrueAchievements' server writes its reviews' dates, not the browser's en-GB Sept
      test('should write September as Sep', () => {
        expect(
          gearsDates((page) => writeDates(page, ['09-27-2008 03:11 PM', '09-02-2014 01:45 AM', '09-03-2026 03:45 AM']))
        ).toEqual(['27 Sep 2008', '02 Sep 2014', '03 Sep 2026']);
      });
    });

    test('should read no reviews for a game rated but not yet reviewed', () => {
      expect(
        getGamertagNationReviews(
          readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/no-reviews.html'),
          'https://www.gamertagnation.com/game/digimon-survive/reviews'
        )
      ).toEqual({
        kind: 'players',
        average: { text: '4.00 / 5', share: 0.8 },
        ratings: 1,
        breakdown: [],
        reviews: [],
        readAt: now.getTime()
      });
    });

    test('should read a game the site knows that nobody has rated as players with no ratings, not as not found', () => {
      expect(
        getGamertagNationReviews(
          readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/no-ratings.html'),
          'https://www.gamertagnation.com/game/bunker-tidy-up/reviews'
        )
      ).toEqual({
        kind: 'players',
        average: { text: '0.00 / 5', share: 0 },
        ratings: 0,
        breakdown: [],
        reviews: [],
        readAt: now.getTime()
      });
    });

    // The most any captured page has is 204, so the comma is put in as the site would write a thousand
    test('should read counts of a thousand or more, written with a comma', () => {
      const page = readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/gears-of-war.html');
      find('#game-rating-votes', page).textContent = '1,204 ratings';
      find('.review-actions-up .count', page).textContent = '1,028';

      const read = getGamertagNationReviews(page, 'https://www.gamertagnation.com/game/gears-of-war/reviews');

      expect(read).toMatchObject({ ratings: 1204, reviews: [{ votes: { up: 1028 } }, {}, {}] });
    });

    test('should read a new game nobody has rated, whose page has no average at all, as players with no ratings', () => {
      expect(
        getGamertagNationReviews(
          readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/rayman-legends-retold.html'),
          'https://www.gamertagnation.com/game/rayman-legends-retold/reviews'
        )
      ).toEqual({
        kind: 'players',
        average: null,
        ratings: 0,
        breakdown: [],
        reviews: [],
        readAt: now.getTime()
      });
    });

    test("should say there is no review for a game the site doesn't know", () => {
      expect(
        getGamertagNationReviews(
          readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/no-active-game.html'),
          'https://www.gamertagnation.com/game/wagon-keep/reviews'
        )
      ).toEqual({ kind: 'not-found', readAt: now.getTime() });
    });

    test('should read nothing from a filtered list, such as its Ratings view, so the reviews stay', () => {
      expect(
        getGamertagNationReviews(
          readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/ratings-filter.html'),
          'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews?filter=ratings'
        )
      ).toBeNull();
    });

    test('should read no reviews from rows that are ratings alone, with no review title', () => {
      const review = getGamertagNationReviews(
        readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/ratings-filter.html'),
        gtaVi
      );

      expect(review?.kind === 'players' && [review.ratings, review.reviews]).toEqual([12, []]);
    });

    test("should drop the session id the site adds to a review's link", () => {
      const page = readFixtureDocument('@ta-x-test-views/gamertag-nation-reviews/gta-vi.html');
      page.querySelector('strong > a')?.setAttribute('href', 'review.php?s=6a64cf336319e145b805dc349154338c&r=1272');

      const review = getGamertagNationReviews(page, gtaVi);

      expect(review?.kind === 'players' && review.reviews.map(({ href }) => href)).toEqual([
        'https://www.gamertagnation.com/review.php?r=1272'
      ]);
    });
  });
});
