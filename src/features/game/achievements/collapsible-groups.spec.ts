import { isAppliedLive, settings } from '@ta-x-storage';
import { changeSettingLive, expectAppliesLive, find, setHtml, setSettings, tick } from '@ta-x-test';

import styles from '../shared/styles';

import { collapsibleGroups } from './collapsible-groups';

const { achievements } = settings.game;

// The gate in front of the shared collapsible groups (their own spec covers the buttons): the setting, applied live,
// and a page with DLC groups to collapse
describe('game/achievements/collapsible-groups', () => {
  const applied = (): boolean => find('main').classList.contains(styles.collapsibleGroups);
  const main = (): string => find('main').outerHTML;
  // Starts it, stopping it when the test ends
  const start = async (): Promise<void> => {
    onTestFinished(collapsibleGroups());
    await tick();
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/game-achievements/gears-of-war-won.html', {
      url: 'https://www.trueachievements.com/game/Human-Fall-Flat/achievements'
    });
  });

  test('should apply live on a game without DLC, with nothing to collapse when turned on', async () => {
    setHtml('@ta-x-test-views/game-achievements/lego-pirates.html');
    setSettings({ 'game.achievements.collapsibleGroups': false });
    await start();
    const served = main();

    expect(isAppliedLive(achievements.collapsibleGroups)).toBe(true);
    await changeSettingLive(achievements.collapsibleGroups, true);

    expect(applied()).toBe(false);
    expect(main()).toBe(served);
  });

  test("should apply live: on, off and on again from the menu, off giving the site's rows back exactly", async () => {
    setSettings({ 'game.achievements.collapsibleGroups': false });
    await start();
    expect(isAppliedLive(achievements.collapsibleGroups)).toBe(true);

    await expectAppliesLive(achievements.collapsibleGroups, main);
  });
});
