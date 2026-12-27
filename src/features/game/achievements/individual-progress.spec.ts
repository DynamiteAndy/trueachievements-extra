import * as taxFetch from '@ta-x-fetch';
import { memoizedFetches } from '@ta-x-fetch';
import * as taxLib from '@ta-x-lib';
import { isAppliedLive, settings } from '@ta-x-storage';
import {
  changeSettingLive,
  expectAppliesLive,
  find,
  readFixture,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  tick
} from '@ta-x-test';

import { dlcGroupHeader } from '../shared/achievement-groups';
import { progressHeaders, progressOf, start } from '../shared/individual-progress.spec-helpers';

import { collapsibleGroups } from './collapsible-groups';
import { individualProgress } from './individual-progress';

const { achievements } = settings.game;

describe('game/achievements/individual-progress', () => {
  beforeEach(() => {
    setHtml('@ta-x-test-views/empty.html');
  });

  test('should leave the page as it is when the page fetched with every status has no list', async () => {
    setHtml('@ta-x-test-views/game-achievements/won-with-dlc-not-won-status.html', {
      url: 'https://www.trueachievements.com/game/Gears-of-War-4/achievements'
    });
    setSettings({ 'game.achievements.individualProgress': true });
    // The full list's page without its main
    const page = readFixtureDocument('@ta-x-test-views/game-achievements/won-with-dlc.html');
    required(page.querySelector('main')).remove();
    vi.spyOn(taxFetch, 'fetchOk').mockResolvedValueOnce(new Response(page.documentElement.outerHTML));
    const served = find('main').innerHTML;

    await start(individualProgress);

    expect(find('main').innerHTML).toBe(served);
  });

  // The page has no group headers to show progress in, so the full list would be fetched for nothing
  test('should fetch nothing for a game without DLC set to Not Won, its setting still applying live', async () => {
    setHtml('@ta-x-test-views/game-achievements/lego-pirates.html');
    find('#rdoAllAchievements').removeAttribute('checked');
    find('#rdoNotWonAchievements').setAttribute('checked', 'checked');
    setSettings({ 'game.achievements.individualProgress': true });
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk');

    await start(individualProgress);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(isAppliedLive(achievements.individualProgress)).toBe(true);
  });

  // A copy cached earlier (here from before anything was won) would miss what's been won since
  test('should fetch the page with every status shown, fresh and keeping no copy, when set to Not Won', async () => {
    const url = 'https://www.trueachievements.com/game/Gears-of-War-4/achievements';
    await memoizedFetches.set(url, readFixture('@ta-x-test-views/game-achievements/age-of-empires-2.html'));
    setHtml('@ta-x-test-views/game-achievements/won-with-dlc-not-won-status.html', { url });
    setSettings({ 'game.achievements.individualProgress': true });
    const fetchSpy = vi
      .spyOn(taxFetch, 'fetchOk')
      .mockResolvedValueOnce(new Response(readFixture('@ta-x-test-views/game-achievements/won-with-dlc.html')));
    const keepSpy = vi.spyOn(memoizedFetches, 'set');

    await start(individualProgress);

    expect(fetchSpy.mock.calls).toEqual([[url]]);
    expect(keepSpy).not.toHaveBeenCalled();
    expect(progressOf(progressHeaders().baseGame)).toEqual({
      trueAchievement: '1,283/1,590',
      gamerscore: '930/1,000',
      achievements: '38/39'
    });
  });

  // All lists every achievement, and Won every one won under its group's header, which is all the progress needs
  test.each([
    ['All', 'won-with-dlc.html'],
    ['Won', 'won-with-dlc-won-status.html']
  ])('should read a page set to %s as it is, fetching nothing and keeping no copy', async (_, fixture) => {
    setHtml(`@ta-x-test-views/game-achievements/${fixture}`, {
      url: 'https://www.trueachievements.com/game/Gears-of-War-4/achievements'
    });
    setSettings({ 'game.achievements.individualProgress': true });
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk');
    const keepSpy = vi.spyOn(memoizedFetches, 'set');

    await start(individualProgress);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(keepSpy).not.toHaveBeenCalled();
    expect(progressOf(progressHeaders().baseGame)).toEqual({
      trueAchievement: '1,283/1,590',
      gamerscore: '930/1,000',
      achievements: '38/39'
    });
  });

  test.each([
    {
      view: '@ta-x-test-views/game-achievements/age-of-empires-2.html',
      baseGame: { trueAchievement: '0/6,540', gamerscore: '0/1,000', achievements: '0/100' },
      // The one DLC group the capture keeps an achievement of
      dlcGroup: 'Return of Rome',
      dlc: { trueAchievement: '0/1,446', gamerscore: '0/300', achievements: '0/36' }
    },
    {
      view: '@ta-x-test-views/game-achievements/won-with-dlc.html',
      baseGame: { trueAchievement: '1,283/1,590', gamerscore: '930/1,000', achievements: '38/39' },
      dlc: { trueAchievement: '376/376', gamerscore: '195/195', achievements: '7/7' }
    },
    {
      view: '@ta-x-test-views/game-achievements/won-with-dlc-won-status.html',
      memoizedView: '@ta-x-test-views/game-achievements/won-with-dlc.html',
      baseGame: { trueAchievement: '1,283/1,590', gamerscore: '930/1,000', achievements: '38/39' },
      dlc: { trueAchievement: '376/376', gamerscore: '195/195', achievements: '7/7' }
    },
    {
      view: '@ta-x-test-views/game-achievements/won-with-dlc-not-won-status.html',
      memoizedView: '@ta-x-test-views/game-achievements/won-with-dlc.html',
      baseGame: { trueAchievement: '1,283/1,590', gamerscore: '930/1,000', achievements: '38/39' },
      dlc: null
    }
  ])(
    "should show each header's TrueAchievement score, gamerscore and achievements if enabled",
    async ({ view, memoizedView, baseGame, dlcGroup, dlc }) => {
      setHtml(view);

      setSettings({ 'game.achievements.individualProgress': true });
      const fetchSpy = vi.spyOn(taxFetch, 'fetchOk');
      fetchSpy.mockResolvedValueOnce(new Response(readFixture(memoizedView || view)));

      await start(individualProgress);

      const headers = progressHeaders();
      expect(progressOf(headers.baseGame)).toEqual(baseGame);
      const dlcHeader = dlcGroup
        ? required(
            [...document.querySelectorAll<HTMLElement>(dlcGroupHeader)].find(
              (header) => find('h2', header).textContent.trim() === dlcGroup
            )
          )
        : headers.dlc;
      expect(progressOf(dlcHeader)).toEqual(dlc);
    }
  );

  // It starts with the other list features once the page is parsed, so it waits for a task of its own
  test('should leave the list alone until it has a task of its own', async () => {
    setHtml('@ta-x-test-views/game-achievements/age-of-empires-2.html');
    setSettings({ 'game.achievements.individualProgress': true });
    // Its first step reads the game's page (this one shows achievements not won, so it fetches the full list)
    const read = vi
      .spyOn(taxFetch, 'fetchOk')
      .mockResolvedValue(new Response(readFixture('@ta-x-test-views/game-achievements/age-of-empires-2.html')));

    // Queued before it starts, so this comes just before a task of its own would
    const taskBefore = tick();
    onTestFinished(individualProgress());
    await taskBefore;

    expect(read).not.toHaveBeenCalled();

    await tick();

    expect(read).toHaveBeenCalledOnce();
  });

  describe('applied live', () => {
    const main = (): string => find('main').innerHTML;
    // The base game's and the DLC's headers as the site serves won-with-dlc.html, and with progress shown
    const served = {
      baseGame: { trueAchievement: '1,590', gamerscore: '1,000', achievements: '39' },
      dlc: { trueAchievement: '376', gamerscore: '195', achievements: '7' }
    };
    const shown = {
      baseGame: { trueAchievement: '1,283/1,590', gamerscore: '930/1,000', achievements: '38/39' },
      dlc: { trueAchievement: '376/376', gamerscore: '195/195', achievements: '7/7' }
    };
    const headers = () => {
      const { baseGame, dlc } = progressHeaders();
      return { baseGame: progressOf(baseGame), dlc: progressOf(dlc) };
    };
    // Set to Not Won, so turned on it fetches the full list
    const openNotWon = () =>
      setHtml('@ta-x-test-views/game-achievements/won-with-dlc-not-won-status.html', {
        url: 'https://www.trueachievements.com/game/Gears-of-War-4/achievements'
      });

    beforeEach(() => {
      // Every status shown, so it reads the page itself
      setHtml('@ta-x-test-views/game-achievements/won-with-dlc.html', {
        url: 'https://www.trueachievements.com/game/Opus-Castle/achievements'
      });
      setSettings({ 'game.achievements.individualProgress': false });
    });

    test("should apply live: on, off and on again from the menu, off giving each header's own text back", async () => {
      await start(individualProgress);
      expect(isAppliedLive(achievements.individualProgress)).toBe(true);
      expect(headers()).toEqual(served);

      await expectAppliesLive(achievements.individualProgress, main);
      expect(headers()).toEqual(shown);
    });

    test("should count each group's achievements when turned on after collapsible groups wrapped them", async () => {
      // Collapsible groups first (each group in a task of its own: no waiting here), as on a page loaded with it on
      vi.spyOn(taxLib, 'yieldToPage').mockResolvedValue(undefined);
      setSettings({ 'game.achievements.collapsibleGroups': true });
      onTestFinished(collapsibleGroups());
      await start(individualProgress);
      const wrapped = main();

      await changeSettingLive(achievements.individualProgress, true);
      expect(headers()).toEqual(shown);

      await changeSettingLive(achievements.individualProgress, false);
      expect(main()).toBe(wrapped);
    });

    test('should fetch nothing when turned off while it waits for its task', async () => {
      openNotWon();
      await start(individualProgress);
      const fetchSpy = vi.spyOn(taxFetch, 'fetchOk');
      const before = main();

      // On, and off again before its task came
      setSettings({ 'game.achievements.individualProgress': true });
      setSettings({ 'game.achievements.individualProgress': false });
      await tick();

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(main()).toBe(before);
    });

    test('should never write the headers when turned off while it fetches the full list', async () => {
      openNotWon();
      const page = new Response(readFixture('@ta-x-test-views/game-achievements/won-with-dlc.html'));
      const readSpy = vi.spyOn(page, 'text');
      const fullList = Promise.withResolvers<Response>();
      const fetchSpy = vi.spyOn(taxFetch, 'fetchOk').mockReturnValueOnce(fullList.promise);
      await start(individualProgress);
      await changeSettingLive(achievements.individualProgress, true);
      expect(fetchSpy).toHaveBeenCalledOnce();
      // Any change to the list at any moment, not only at the end (stats written and put straight back)
      const changed = vi.fn();
      const watcher = new MutationObserver(changed);
      watcher.observe(find('main'), { attributes: true, characterData: true, childList: true, subtree: true });
      onTestFinished(() => watcher.disconnect());

      await changeSettingLive(achievements.individualProgress, false);
      fullList.resolve(page);
      // The headers would be written as soon as it's read
      await vi.waitFor(() => expect(readSpy).toHaveResolved());
      await tick();

      expect(changed).not.toHaveBeenCalled();
    });
  });
});
