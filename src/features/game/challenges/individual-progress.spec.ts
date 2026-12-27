import * as taxFetch from '@ta-x-fetch';
import { isAppliedLive, settings } from '@ta-x-storage';
import { readFixture, setHtml } from '@ta-x-test';

import {
  describeOverrideLive,
  progressHeaders,
  progressOf,
  setOwnProgress,
  start
} from '../shared/individual-progress.spec-helpers';

import { individualProgress } from './individual-progress';

const { achievements, challenges } = settings.game;

describe('game/challenges/individual-progress', () => {
  beforeEach(() => {
    setHtml('@ta-x-test-views/empty.html');
  });

  // The page has no All achievements status (only its own All challenges), so it reads the full list from the game's
  // achievements page even with every challenge shown
  test.each([
    {
      view: '@ta-x-test-views/game-challenges/won-with-dlc.html',
      memoizedView: '@ta-x-test-views/game-achievements/elder-scrolls-online-won-with-dlc.html'
    }
  ])("should always read the game's achievements page ($view)", async ({ view, memoizedView }) => {
    setHtml(view, { url: 'https://www.trueachievements.com/game/Sea-of-Thieves/challenges' });

    setOwnProgress('challenges', true);
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk');
    fetchSpy.mockResolvedValueOnce(new Response(readFixture(memoizedView || view)));

    await start(individualProgress);

    // The challenges are read from the game's achievements page
    expect(fetchSpy.mock.calls).toEqual([['https://www.trueachievements.com/game/Sea-of-Thieves/achievements']]);
  });

  // The page has no group headers to show progress in
  test('should fetch nothing for a game without DLC, its setting still applying live', async () => {
    setHtml('@ta-x-test-views/game-challenges/zoo-tycoon-no-dlc.html', {
      url: 'https://www.trueachievements.com/game/Zoo-Tycoon/challenges'
    });
    setOwnProgress('challenges', true);
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk');

    await start(individualProgress);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(isAppliedLive(challenges.individualProgress)).toBe(true);
  });

  describeOverrideLive('challenges', {
    individualProgress,
    // No All achievements status on the page: the game's achievements page is fetched each time it's turned on
    open: () => {
      setHtml('@ta-x-test-views/game-challenges/won-with-dlc.html', {
        url: 'https://www.trueachievements.com/game/Sea-of-Thieves/challenges'
      });
      vi.spyOn(taxFetch, 'fetchOk').mockImplementation(
        async () =>
          new Response(readFixture('@ta-x-test-views/game-achievements/elder-scrolls-online-won-with-dlc.html'))
      );
    },
    read: () => progressOf(progressHeaders().baseGame),
    served: { trueAchievement: '6,340', gamerscore: '1,000', achievements: '45' },
    shown: { trueAchievement: '42/6,340', gamerscore: '30/1,000', achievements: '6/45' },
    own: challenges.individualProgress,
    registered: [
      challenges.overrideAchievementsIndividualProgress,
      challenges.individualProgress,
      achievements.individualProgress
    ]
  });
});
