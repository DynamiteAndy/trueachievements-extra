import { settings } from '@ta-x-storage';
import { expectAppliesLive, find, setHtml, setSettings, tick } from '@ta-x-test';

import { leaderboardLinks } from './leaderboard-links';

// The gate in front of the shared leaderboard links (their own spec covers the links): the setting, applied live
describe('game/achievements/leaderboard-links', () => {
  test("should apply live: on, off and on again from the menu, off giving the site's rows back exactly", async () => {
    setHtml('@ta-x-test-views/game-achievements/lego-pirates.html', {
      url: 'https://www.trueachievements.com/game/Example/achievements'
    });
    setSettings({ 'game.achievements.leaderboardLinks': false });
    onTestFinished(leaderboardLinks());
    await tick();

    await expectAppliesLive(settings.game.achievements.leaderboardLinks, () => find('main').outerHTML);
  });
});
