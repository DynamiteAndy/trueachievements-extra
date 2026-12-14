import { AchievementsRegex } from '@ta-x-site';
import { find, readFixtureDocument, required, setHtml, stillParsing, tick } from '@ta-x-test';

import { getGuideLinks, setGuideLinks } from '../shared';

import { getGamertagNationGuides } from './guide-pages';
import { getAchievement, loadGuideSite, matchPages, saveGuideLinks, shownGuides } from './guide-site-links';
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
    saveGuideLinks(site, [{ url: guideUrl, guides: null, importing: false }]);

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
      saveGuideLinks(site, [{ url: guideUrl, guides: null, importing: false }]);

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

  // The site marks an achievement it's hiding from the viewer (signed out, or "Show secret achievements I don't have"
  // off) `data-secret="achievement"`, its real title still in the markup under a "SECRET" overlay (GTA V's A Friendship
  // Resurrected, signed out). Its title is read all the same, so its imported guide shows
  test.each([
    ['shown', 'with-solutions.html', 'Combat Veteran'],
    ['hidden', 'a-friendship-resurrected-secret.html', 'A Friendship Resurrected']
  ])("should read the achievement's title, %s by the site", async (_, fixture, title) => {
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(true);
    setHtml(`@ta-x-test-views/achievement-page/${fixture}`);

    expect((await getAchievement())?.title).toBe(title);
  });

  // The script starts while the page loads, and can find the title's element before the site's parser has put its text
  // in: the title is read once the page is parsed, or no guide would match
  test("should read the achievement's title once the page is parsed, not while its element is still empty", async () => {
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(true);
    const parsed = stillParsing();
    const title = find('.ach-panel .title');
    const text = title.textContent;
    title.textContent = '';

    const read = getAchievement();
    await tick();
    title.textContent = text;
    parsed();

    expect((await read)?.title).toBe(text.trim());
  });

  // Read as written, so its line breaks and runs of spaces are made single spaces here: guides match it exactly
  test("should read the achievement's title with its whitespace tidied, as it shows", async () => {
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(true);
    find('.ach-panel .title').textContent = '\n  Combat\n   Veteran  ';

    expect((await getAchievement())?.title).toBe('Combat Veteran');
  });

  // The site hides the achievement's title while the page loads, so it isn't shown yet when it's read (its innerText is
  // empty)
  test("should read the achievement's title while the site hides it", async () => {
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(true);
    const title = find('.ach-panel .title');
    Object.defineProperty(title, 'innerText', { get: () => '' });

    expect((await getAchievement())?.title).toBe(title.textContent.trim());
  });

  // Its id from its panel's, its description and what it's worth, which tell apart achievements sharing a title
  test("should read the achievement's id, description and gamerscore with its title", async () => {
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(true);

    expect(await getAchievement()).toEqual({
      id: '34853',
      title: 'Combat Veteran',
      description: 'Defeat 1000 enemies',
      gamerscore: 50
    });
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
      saveGuideLinks(site, [{ url: guideUrl, guides: null, importing: false }]);

      expect(getGuideLinks(site.setting, 'Gears-of-War-Judgment')).toEqual([guideUrl]);
    });
  });

  // Gears of War's Gamertag Nation guide page: two members' guides to Inconceivable!
  test("should show each guide linking the achievement on one page, one after the other, as a site's guides", () => {
    const url = 'https://www.gamertagnation.com/game/gears-of-war/guides';
    const guides = getGamertagNationGuides(
      readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/gears-of-war-inconceivable.html'),
      url
    );
    const achievement = { id: '14426', title: 'Inconceivable!', description: '' };

    expect(
      shownGuides(matchPages([{ url, guides }], achievement, {}, [])).map(({ url: page, guide }) => [
        page,
        guide.author
      ])
    ).toEqual([
      [url, 'B8TINGU'],
      [url, 'thanatos8285']
    ]);
  });
});
