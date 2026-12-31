import { isAppliedLive, settings } from '@ta-x-storage';
import { expectAppliesLive, find, setHtml, setSettings, tick } from '@ta-x-test';

import styles from '../shared/styles';

import { leaderboardLinks } from './leaderboard-links';

const { achievements, challenges } = settings.game;

// The gate in front of the shared leaderboard links (their own spec covers the links): the setting, inherited from the
// achievements' unless its override is on, applied live
describe('game/challenges/leaderboard-links', () => {
  const main = (): string => find('main').outerHTML;
  // Starts it, stopping it when the test ends
  const start = async (): Promise<void> => {
    onTestFinished(leaderboardLinks());
    await tick();
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/game-challenges/won-with-dlc.html', {
      url: 'https://www.trueachievements.com/game/Sea-of-Thieves/challenges'
    });
  });

  test("should do nothing with its override on and its own setting off, though the achievements' is on", async () => {
    setSettings({
      'game.achievements.leaderboardLinks': true,
      'game.challenges.overrideAchievementsPageSettings': true,
      'game.challenges.leaderboardLinks': false
    });

    await start();

    expect(document.querySelector(`.${styles.achievementLeaderboardLinks}`)).toBeNull();
  });

  test("should apply the achievements' setting live while the override is off", async () => {
    setSettings({ 'game.achievements.leaderboardLinks': false });
    await start();

    await expectAppliesLive(achievements.leaderboardLinks, main);
  });

  test('should apply its own setting live while the override is on', async () => {
    setSettings({
      'game.challenges.overrideAchievementsPageSettings': true,
      'game.challenges.leaderboardLinks': false
    });
    await start();

    await expectAppliesLive(challenges.leaderboardLinks, main);
  });

  test('should register the override as applied live, until stopped', () => {
    const stop = leaderboardLinks();
    expect(isAppliedLive(challenges.overrideAchievementsPageSettings)).toBe(true);

    stop();

    expect(isAppliedLive(challenges.overrideAchievementsPageSettings)).toBe(false);
  });
});
