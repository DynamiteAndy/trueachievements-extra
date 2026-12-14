import { settings } from '@ta-x-storage';
import {
  changeSettingLive,
  click,
  expectAppliesLive,
  find,
  openTab,
  setHtml,
  setSettings,
  submitAsk
} from '@ta-x-test';
import { act } from 'preact/test-utils';

import { guideSitesStyles } from '../shared';
import { guideLinkSelectors } from '../shared/guide-sites/guide-links.spec-helpers';

import { setCopiedReviewCount } from './copied-review-counts';
import {
  gta6,
  handOverReviewFixture,
  linkReviews,
  openReviewsWith,
  reviewReadsSettled
} from './extra-reviews.spec-helpers';
import { importReviews } from './import-reviews';
import { importedReviews } from './imported-reviews';
import { countCopiedReviews } from './reviews-tab-count';
import styles from './styles';

describe('game/extra-reviews/reviews-tab-count', () => {
  const { extraReviews } = settings.game;
  const { xboxReview } = gta6;

  // The Reviews tab's label, selected on the Reviews tab itself
  const tab = (): HTMLElement => find('#divTabs li.selected > span');
  const page = (): string => document.body.innerHTML;

  // linkReviews (from the spec helpers) links a game to GTA VI's XboxAchievements review (one) and Gamertag Nation
  // players' reviews (one), both read
  const openReviews = (fixture: string, game: string, on?: Record<string, boolean>): Promise<void> =>
    openReviewsWith(countCopiedReviews, fixture, game, on);

  test("should add a site's copied review to the tab's count on, keeping its * for the official review, and take it off again exactly", async () => {
    linkReviews('Grand-Theft-Auto-VI');
    await openReviews('gta-vi-official-and-user-review', 'Grand-Theft-Auto-VI');
    expect(tab().textContent).toBe('Reviews1*');

    await expectAppliesLive(extraReviews.showXboxAchievementsReviews, page, reviewReadsSettled);

    expect(tab().textContent).toBe('Reviews2*');
  });

  test("should count a site's copied review on a tab whose count is a lone *, an official review and no user reviews", async () => {
    linkReviews('Adventure-Time-Explore-the-Dungeon-Because-IDK');
    await openReviews('adventure-time-official-review-only', 'Adventure-Time-Explore-the-Dungeon-Because-IDK');
    expect(tab().textContent).toBe('Reviews*');

    await expectAppliesLive(extraReviews.showXboxAchievementsReviews, page, reviewReadsSettled);

    expect(tab().textContent).toBe('Reviews1*');
  });

  test("should add every site's copied reviews that's on", async () => {
    linkReviews('GForce');

    await openReviews('g-force-user-review', 'GForce', {
      showXboxAchievementsReviews: true,
      showGamertagNationReviews: true
    });

    expect(tab().textContent).toBe('Reviews3');
  });

  test('should give the tab a count of its own where the site shows none, as the site does, and take it away again', async () => {
    linkReviews('Thor-God-of-Thunder');
    await openReviews('thor-no-reviews', 'Thor-God-of-Thunder');
    expect(tab().querySelector('span.alert')).toBeNull();

    await expectAppliesLive(extraReviews.showGamertagNationReviews, page, reviewReadsSettled);

    expect(find('span.alert > u', tab()).textContent).toBe('1');
  });

  test('should keep its own count up to date as another site is turned on and off, still one count', async () => {
    const counts = (): string[] => [...tab().querySelectorAll('span.alert > u')].map((count) => count.textContent);
    linkReviews('Thor-God-of-Thunder');
    await openReviews('thor-no-reviews', 'Thor-God-of-Thunder', { showGamertagNationReviews: true });
    // Settled before a site is turned on, so the read it brings comes from the effect running again
    await act(reviewReadsSettled);
    expect(counts()).toEqual(['1']);

    await changeSettingLive(extraReviews.showXboxAchievementsReviews, true);
    await act(reviewReadsSettled);
    expect(counts()).toEqual(['2']);

    // Turning a site off reads nothing, so no later render puts back a count taken for the site's own
    await changeSettingLive(extraReviews.showXboxAchievementsReviews, false);
    await act(reviewReadsSettled);
    expect(counts()).toEqual(['1']);
  });

  test('should leave the count alone while nothing is copied', async () => {
    await openReviews('gta-vi-official-and-user-review', 'Grand-Theft-Auto-VI', { showXboxAchievementsReviews: true });

    expect(tab().textContent).toBe('Reviews1*');
  });

  test('should read no stored review while every site is off, however many the game links', async () => {
    linkReviews('Grand-Theft-Auto-VI');
    const read = vi.spyOn(importedReviews, 'get');

    await openReviews('gta-vi-official-and-user-review', 'Grand-Theft-Auto-VI');

    expect(read).not.toHaveBeenCalled();
    expect(tab().textContent).toBe('Reviews1*');
  });

  test("should read each linked review page once on the Reviews tab, the count and the section sharing the page's read", async () => {
    linkReviews('Grand-Theft-Auto-VI');
    const read = vi.spyOn(importedReviews, 'get');

    await openReviews('gta-vi-official-and-user-review', 'Grand-Theft-Auto-VI', {
      showXboxAchievementsReviews: true,
      showGamertagNationReviews: true
    });
    onTestFinished(await importReviews());

    expect(read.mock.calls.map(([url]) => url).toSorted()).toEqual([gta6.gtnReviews, gta6.xboxReview]);
    expect(tab().textContent).toBe('Reviews3*');
  });

  test('should take a review off the count when its link is removed on the Reviews tab', async () => {
    linkReviews('Grand-Theft-Auto-VI');
    await openReviews('gta-vi-official-and-user-review', 'Grand-Theft-Auto-VI', { showXboxAchievementsReviews: true });
    onTestFinished(await importReviews());
    expect(tab().textContent).toBe('Reviews2*');

    click(find(guideLinkSelectors.removeLink, find(`.${styles.extraReviews} ${guideLinkSelectors.row}`)));

    await vi.waitFor(() => expect(tab().textContent).toBe('Reviews1*'));
  });

  test('should count a review as its import finishes on the Reviews tab', async () => {
    openTab();
    await openReviews('gta-vi-official-and-user-review', 'Grand-Theft-Auto-VI', { showXboxAchievementsReviews: true });
    onTestFinished(await importReviews());

    submitAsk(find(`.${styles.extraReviews} .${guideSitesStyles.guideLinks}`), xboxReview);
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
    handOverReviewFixture('xbox-achievements-review/gta-6', xboxReview);

    await vi.waitFor(() => expect(tab().textContent).toBe('Reviews2*'));
  });

  test.each([
    {
      fixture: 'game-achievements/lego-pirates',
      game: 'LEGO-Pirates-of-the-Caribbean',
      before: 'Reviews5',
      after: 'Reviews7'
    },
    { fixture: 'game-achievements/thor-not-played', game: 'Thor-God-of-Thunder', before: 'Reviews', after: 'Reviews2' }
  ])(
    "should count the copied reviews in the Reviews tab's link on the game's other pages ($game)",
    async ({ fixture, game, before, after }) => {
      linkReviews(game);
      setHtml(`@ta-x-test-views/${fixture}.html`, {
        url: `https://www.trueachievements.com/game/${game}/achievements`
      });
      setSettings({
        'game.extraReviews.showXboxAchievementsReviews': true,
        'game.extraReviews.showGamertagNationReviews': true
      });
      const link = find(`#divTabs a[href="/game/${game}/reviews"]`);
      expect(link.textContent).toBe(before);

      onTestFinished(await countCopiedReviews());

      expect(link.textContent).toBe(after);
    }
  );

  test("should do nothing off a game's pages", async () => {
    setHtml('@ta-x-test-views/game-reviews/gta-vi-official-and-user-review.html', {
      url: 'https://www.trueachievements.com/gamer/Dynamite+Andy/reviews'
    });
    setSettings({ 'game.extraReviews.showXboxAchievementsReviews': true });

    onTestFinished(await countCopiedReviews());
    // A count mounted on these tabs would show this
    await act(() => setCopiedReviewCount('xbox-achievements', 1));

    expect(tab().textContent).toBe('Reviews1*');
  });
});
