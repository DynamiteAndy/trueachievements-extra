import { find, mountInPage, required } from '@ta-x-test';

import { readReviewFixture } from '../extra-reviews.spec-helpers';
import { reviewSites } from '../review-sites';
import styles from '../styles';

import type { GuideSiteId } from '../../shared';
import type { ImportedReview } from '../imported-review';

import { ReviewVerdict } from './ReviewVerdict';

describe('game/extra-reviews/ReviewVerdict', () => {
  const site = (id: GuideSiteId) => required(reviewSites.find((candidate) => candidate.id === id));

  // What the verdict shows: its paragraphs, its rings' numbers, the names and notes under them, and its bars
  const verdictOf = (id: GuideSiteId, url: string, review: ImportedReview | null) => {
    const { container } = mountInPage(<ReviewVerdict site={site(id)} link={{ url, review, importing: false }} />);
    const verdict = container.querySelector(`.${styles.extraReviewsVerdict}`);

    return (
      verdict && {
        text: [...verdict.querySelectorAll(':scope > p')].map((paragraph) => paragraph.textContent),
        rings: [...verdict.querySelectorAll('svg.progress-ring text')].map((ring) => ring.textContent),
        notes: [...verdict.querySelectorAll(`.${styles.reviewScore} > span`)].map((note) => note.textContent),
        // Each bar's name and number
        bars: [...verdict.querySelectorAll(`.${styles.scoreBars} > li`)].map((bar) =>
          [...bar.children]
            .slice(0, 3)
            .map((part) => part.textContent)
            .join('')
        )
      }
    );
  };

  test.each([
    {
      name: "XboxAchievements' GTA 6 review: its verdict, score and sub-scores, and no community rating, so no names",
      id: 'xbox-achievements' as const,
      fixture: 'xbox-achievements-review/gta-6',
      url: 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/',
      shown: {
        text: [expect.stringMatching(/^Proident qui amet et magna\./)],
        rings: ['100%'],
        notes: [],
        bars: ['Audio100%', 'Visuals100%', 'Playability100%', 'Delivery100%', 'Achievements5%']
      }
    },
    {
      name: "XboxAchievements' Gears of War review (its score left out of the condensed page): the community rating alone",
      id: 'xbox-achievements' as const,
      fixture: 'xbox-achievements-review/gears-of-war',
      url: 'https://www.xboxachievements.com/game/gears-of-war/review/',
      shown: { text: [], rings: ['9 / 10'], notes: ['Community', 'based on 4,455 ratings'], bars: [] }
    },
    {
      name: "PlaystationTrophies' old Adventure Time review: its score from the side column, and no verdict or sub-scores",
      id: 'playstation-trophies' as const,
      fixture: 'playstation-trophies-review/adventure-time',
      url: 'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/',
      shown: { text: [], rings: ['40%'], notes: [], bars: [] }
    },
    {
      name: "Gamertag Nation's GTA VI players: their average, counts and ratings breakdown",
      id: 'gamertag-nation' as const,
      fixture: 'gamertag-nation-reviews/gta-vi',
      url: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews/',
      shown: {
        text: ['Based on 12 ratings, 1 review.'],
        rings: ['4.96 / 5'],
        notes: [],
        bars: ['5 stars84%', '4 stars9%', '3 stars0%', '2 stars9%', '1 star0%']
      }
    },
    {
      name: 'Gamertag Nation\'s Digimon Survive, rated once and never reviewed: "1 rating", and that no one has reviewed it',
      id: 'gamertag-nation' as const,
      fixture: 'gamertag-nation-reviews/no-reviews',
      url: 'https://www.gamertagnation.com/game/digimon-survive/reviews/',
      shown: {
        text: ['Based on 1 rating, 0 reviews.', 'No one has written a review on GamertagNation.com yet.'],
        rings: ['4.00 / 5'],
        notes: [],
        bars: []
      }
    },
    {
      name: "Gamertag Nation's Bunker Tidy Up, which nobody has rated: one line, and no 0.00 ring",
      id: 'gamertag-nation' as const,
      fixture: 'gamertag-nation-reviews/no-ratings',
      url: 'https://www.gamertagnation.com/game/bunker-tidy-up/reviews/',
      shown: {
        text: ['No one has rated or reviewed it on GamertagNation.com yet.'],
        rings: [],
        notes: [],
        bars: []
      }
    },
    {
      name: "Gamertag Nation's Rayman Legends Retold, whose page has no average at all: the same one line",
      id: 'gamertag-nation' as const,
      fixture: 'gamertag-nation-reviews/rayman-legends-retold',
      url: 'https://www.gamertagnation.com/game/rayman-legends-retold/reviews/',
      shown: {
        text: ['No one has rated or reviewed it on GamertagNation.com yet.'],
        rings: [],
        notes: [],
        bars: []
      }
    },
    {
      name: "XboxAchievements' 404 page: that there's no review at the linked page",
      id: 'xbox-achievements' as const,
      fixture: 'xbox-achievements-review/not-found',
      url: 'https://www.xboxachievements.com/game/wagon-keep/review/',
      shown: {
        text: [
          'XboxAchievements.com has no review at this page. If the game has another address there, change the link below.'
        ],
        rings: [],
        notes: [],
        bars: []
      }
    }
  ])('should show $name', ({ id, fixture, url, shown }) => {
    expect(verdictOf(id, url, readReviewFixture(fixture, url))).toEqual(shown);
  });

  test("should link a site's own page from its sentences: the page with no review, or the players' reviews", () => {
    const notFound = 'https://www.xboxachievements.com/game/wagon-keep/review/';
    const players = 'https://www.gamertagnation.com/game/digimon-survive/reviews/';
    const linkIn = (id: GuideSiteId, url: string, fixture: string): string | null =>
      find(
        `.${styles.extraReviewsVerdict} p a`,
        mountInPage(
          <ReviewVerdict site={site(id)} link={{ url, review: readReviewFixture(fixture, url), importing: false }} />
        ).container
      ).getAttribute('href');

    expect([
      linkIn('xbox-achievements', notFound, 'xbox-achievements-review/not-found'),
      linkIn('gamertag-nation', players, 'gamertag-nation-reviews/no-reviews')
    ]).toEqual([notFound, players]);
  });

  test('should show nothing for a page not read yet', () => {
    expect(verdictOf('xbox-achievements', 'https://www.xboxachievements.com/game/outlast/review/', null)).toBeNull();
  });
});
