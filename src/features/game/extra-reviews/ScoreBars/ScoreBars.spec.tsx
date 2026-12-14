import { click, find, mountInPage, required } from '@ta-x-test';

import { readReviewFixture } from '../extra-reviews.spec-helpers';
import styles from '../styles';

import type { ReviewSubScore } from '../imported-review';

import { ScoreBars } from './ScoreBars';

describe('game/extra-reviews/ScoreBars', () => {
  const mountBars = (subScores: ReviewSubScore[]): HTMLElement =>
    find(`ul.${styles.scoreBars}`, mountInPage(<ScoreBars subScores={subScores} />).container);

  // Each bar: its name, how far it's filled and its number
  const barsOf = (list: HTMLElement) =>
    [...list.children].map((bar) => {
      const [name, track, number] = [...bar.children];
      return [name.textContent, find<HTMLElement>(':scope > span', track).style.width, number.textContent];
    });

  const gta6 = (): ReviewSubScore[] => {
    const review = readReviewFixture(
      'xbox-achievements-review/gta-6',
      'https://www.xboxachievements.com/game/grand-theft-auto-6/review/'
    );
    if (review.kind !== 'staff') {
      throw new Error('gta-6 read no staff review');
    }
    return review.subScores;
  };

  test("should fill each of a staff review's sub-scores by its share, with its number", () => {
    expect(barsOf(mountBars(gta6()))).toEqual([
      ['Audio', '100%', '100%'],
      ['Visuals', '100%', '100%'],
      ['Playability', '100%', '100%'],
      ['Delivery', '100%', '100%'],
      ['Achievements', '5%', '5%']
    ]);
  });

  test('should open what the review says about a sub-score from its name, a button, and close it again', () => {
    const list = mountBars(gta6());
    const audio = required(list.firstElementChild);
    const name = find<HTMLButtonElement>(`button.${styles.scoreBarName}`, audio);
    const text = find(`p.${styles.scoreBarText}`, audio);

    // Closed: out of reach of Tab and screen readers, and nothing in a title instead
    expect([
      name.getAttribute('aria-expanded'),
      name.getAttribute('aria-controls'),
      text.hasAttribute('inert')
    ]).toEqual(['false', text.id, true]);
    expect(text.textContent).toMatch(/^Proident qui fugiat quis aute enim qui/);
    expect(audio.hasAttribute('title')).toBe(false);

    click(name);
    expect([name.getAttribute('aria-expanded'), text.hasAttribute('inert')]).toEqual(['true', false]);

    click(name);
    expect([name.getAttribute('aria-expanded'), text.hasAttribute('inert')]).toEqual(['false', true]);
  });

  test("should fill each row of a players' ratings breakdown by its share, its name plain text, as it has nothing to say", () => {
    const review = readReviewFixture(
      'gamertag-nation-reviews/gta-vi',
      'https://www.gamertagnation.com/game/grand-theft-auto-vi/reviews/'
    );
    if (review.kind !== 'players') {
      throw new Error('gta-vi read no players');
    }

    const list = mountBars(required(review.breakdown));

    expect(barsOf(list)).toEqual([
      ['5 stars', '84%', '84%'],
      ['4 stars', '9%', '9%'],
      ['3 stars', '0%', '0%'],
      ['2 stars', '9%', '9%'],
      ['1 star', '0%', '0%']
    ]);
    expect(list.querySelectorAll('button, p')).toHaveLength(0);
  });
});
