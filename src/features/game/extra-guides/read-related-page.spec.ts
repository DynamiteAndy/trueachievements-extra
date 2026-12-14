import { readFixture, setSettings } from '@ta-x-test';

import { isOtherSisterSite, readRelatedPage } from './read-related-page';

describe('game/extra-guides/read-related-page', () => {
  const ps4Url = 'https://www.truetrophies.com/t94736/a-friendship-resurrected-trophy';
  const handedOver = `importedGuides:${ps4Url}/`;

  describe('isOtherSisterSite', () => {
    test.each([
      ['www.truetrophies.com', true],
      ['truesteamachievements.com', true],
      ['www.truesteamachievements.com', true],
      ['www.trueachievements.com', false],
      ['www.xboxachievements.com', false]
    ])('should say whether %s is TrueTrophies or TrueSteamAchievements: %s', (hostname, expected) => {
      expect(isOtherSisterSite(hostname)).toBe(expected);
    });
  });

  describe('readRelatedPage', () => {
    // TrueTrophies' page for A Friendship Resurrected in Grand Theft Auto V (PS4), as an import opened it or the user visited it
    const openPage = (): void => {
      document.documentElement.innerHTML = readFixture(
        '@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html'
      );
      window.location.href = ps4Url;
    };

    test("should hand an imported version's page over whenever it's visited", async () => {
      setSettings({ 'game.extraGuides.showRelatedTrueTrophiesGuides': true });
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([['Grand-Theft-Auto-V', [`${ps4Url}/`]]]));
      openPage();

      await readRelatedPage();

      expect(JSON.parse(String(GM_getValue(handedOver)))).toHaveLength(1);
    });

    test('should hand nothing over with the site turned off', async () => {
      GM_setValue('gameAchievementsRelatedGuideUrl', JSON.stringify([['Grand-Theft-Auto-V', [`${ps4Url}/`]]]));
      openPage();

      await readRelatedPage();

      expect(GM_getValue(handedOver)).toBeUndefined();
    });
  });
});
