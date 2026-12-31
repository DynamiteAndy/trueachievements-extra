import { settings } from '@ta-x-storage';
import { expectAppliesLive, find, setHtml, setSettings, tick } from '@ta-x-test';

import styles from '../shared/styles';

import { leaderboardLinks } from './leaderboard-links';

const { achievements, dlc } = settings.game;

// The gate in front of the shared leaderboard links (their own spec covers the links): the setting, inherited from the
// achievements' unless its override is on, applied live
describe('game/dlc/leaderboard-links', () => {
  const main = (): string => find('main').outerHTML;
  // Starts it, stopping it when the test ends
  const start = async (): Promise<void> => {
    onTestFinished(leaderboardLinks());
    await tick();
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/game-dlc/won.html', { url: 'https://www.trueachievements.com/game/Gears-of-War-3/dlc' });
  });

  test("should do nothing with its override on and its own setting off, though the achievements' is on", async () => {
    setSettings({
      'game.achievements.leaderboardLinks': true,
      'game.dlc.overrideAchievementsPageSettings': true,
      'game.dlc.leaderboardLinks': false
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
      'game.dlc.overrideAchievementsPageSettings': true,
      'game.dlc.leaderboardLinks': false
    });
    await start();

    await expectAppliesLive(dlc.leaderboardLinks, main);
  });
});
