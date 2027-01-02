import { find, required, setHtml } from '@ta-x-test';

import { getGuideLinks, setGuideLinks } from '../shared';

import { linkGuidePage, loadGuideSite } from './guide-site-links';
import { guideSites } from './guide-sites';

describe('game/extra-guides/guide-site-links', () => {
  const site = required(guideSites.find(({ id }) => id === 'xbox-achievements'));
  const guideUrl = 'https://www.xboxachievements.com/game/g-force/guide/';

  // G-Force's Combat Veteran page, its game link pointing outside /game/, so there's no game name to keep links under
  beforeEach(() => {
    setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
    find<HTMLAnchorElement>('.game h2 a').href = 'https://www.trueachievements.com/gamer/GForce';
  });

  test("should load no links when the game's link has no game name", async () => {
    setGuideLinks(site.setting, '', [guideUrl]);

    expect(await loadGuideSite(site)).toEqual({ links: [], pages: [] });
  });

  test("should save no links when the game's link has no game name", () => {
    linkGuidePage(site, guideUrl);

    expect(getGuideLinks(site.setting, '')).toEqual([]);
  });

  describe("on a page without the game's link", () => {
    // Every one: the fixture has the gamer's link under .game h2 too
    beforeEach(() => {
      document.querySelectorAll('.game h2 a').forEach((link) => link.remove());
    });

    test('should load no links', async () => {
      setGuideLinks(site.setting, '', [guideUrl]);

      expect(await loadGuideSite(site)).toEqual({ links: [], pages: [] });
    });

    test('should save no links', () => {
      linkGuidePage(site, guideUrl);

      expect(getGuideLinks(site.setting, '')).toEqual([]);
    });
  });

  // Each guide site keeps its linked guide pages in its own setting (a swap would mix two sites' links)
  test('should keep each guide site under its own setting', () => {
    expect(guideSites.map(({ id, setting }) => [id, setting])).toEqual([
      ['xbox-achievements', 'gameAchievementsXboxAchievementsGuideUrl'],
      ['gamertag-nation', 'gameAchievementsGamertagNationGuideUrl'],
      ['playstation-trophies', 'gameAchievementsPlaystationTrophiesGuideUrl'],
      ['psnprofiles', 'gameAchievementsPsnProfilesGuideUrl']
    ]);
  });

  // The guides run on a game's DLC pages too, which link the game the same way
  describe("on a game's DLC page", () => {
    beforeEach(() => {
      setHtml('@ta-x-test-views/game-dlc/won.html');
    });

    test("should load the game's links, with no achievement to match a guide to", async () => {
      setGuideLinks(site.setting, 'Gears-of-War-Judgment', [guideUrl]);

      const loaded = await loadGuideSite(site);

      expect([loaded.links.map(({ url }) => url), loaded.pages]).toEqual([
        [guideUrl],
        [{ url: guideUrl, guides: null }]
      ]);
    });

    test("should save links under the game's name", () => {
      linkGuidePage(site, guideUrl);

      expect(getGuideLinks(site.setting, 'Gears-of-War-Judgment')).toEqual([guideUrl]);
    });
  });
});
