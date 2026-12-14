import * as taxFetch from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import {
  click,
  emptyMemoizedFetches,
  emptyPage,
  find,
  openTab,
  outcome,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  stillParsing,
  tick,
  useFakeTimers
} from '@ta-x-test';

import { setGuideLinks } from '../shared';

import { getGamertagNationGuides, getPsnProfilesGuides } from './guide-pages';
import { guideSitePanel, guideSiteTabPanel } from './guide-site-panel.spec-helpers';
import { importGuides } from './import-guides';
import { handOverImportedGuides } from './imported-guides';
import { loadSharedTitles, readSharedTitles } from './shared-titles';
import styles from './styles';

// Age of Empires II's Persian Victory: the game's (5 guides on the site) and its Return of Rome DLC's (1 guide) share
// the title, and Gamertag Nation and PSNProfiles each have one guide titled so
describe('game/extra-guides/shared-titles', () => {
  const game = 'Age-of-Empires-II-Definitive-Edition';
  const listUrl = `https://www.trueachievements.com/game/${game}/achievements`;
  const list = '@ta-x-test-views/game-achievements/age-of-empires-2.html';
  // A game with no titles shared
  const opusUrl = 'https://www.trueachievements.com/game/Opus-Castle/achievements';
  const base = '287396';
  const dlc = '392907';
  const achievementUrl = `https://www.trueachievements.com/a${base}/persian-victory-achievement`;
  const achievementPage = '@ta-x-test-views/achievement-page/persian-victory.html';
  const sharing = [
    { id: base, title: 'Persian Victory', description: 'Win a game playing as the Persians.', gamerscore: 5 },
    { id: dlc, title: 'Persian Victory', description: 'Win a game as the Persians in Return of Rome.', gamerscore: 5 }
  ];
  const gtnUrl = 'https://www.gamertagnation.com/game/age-of-empires-ii-definitive-edition/guides';
  const psnUrl = 'https://psnprofiles.com/guide/23032-age-of-empires-ii-trophy-guide';

  const listResponse = (): Response => new Response(readFixtureDocument(list).documentElement.outerHTML);
  // The achievements page asked for signed out and signed in, giving each request as it's made
  const answerList = ({ signedOut = listResponse, signedIn = listResponse } = {}): string[] => {
    const asked: string[] = [];
    vi.spyOn(taxFetch, 'fetchSignedOut').mockImplementation(async (url) => {
      asked.push(`signed out: ${url}`);
      return signedOut();
    });
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async (url) => {
      asked.push(`signed in: ${url}`);
      return signedIn();
    });
    return asked;
  };
  const refused = (): Response => new Response('', { status: 403 });
  const unreachable = (): Response => {
    throw new TypeError('Failed to fetch');
  };
  const noList = (): Response => new Response(emptyPage);

  // Its guides for Aztec Victory, Berber Victory and Persian Victory
  const gtnGuides = () =>
    getGamertagNationGuides(
      readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/age-of-empires-2.html'),
      gtnUrl
    );
  const linkGuides = (): void => {
    setGuideLinks('gameAchievementsGamertagNationGuideUrl', game, [gtnUrl]);
    setGuideLinks('gameAchievementsPsnProfilesGuideUrl', game, [psnUrl]);
    handOverImportedGuides(gtnUrl, gtnGuides());
    handOverImportedGuides(
      psnUrl,
      getPsnProfilesGuides(readFixtureDocument('@ta-x-test-views/psnprofiles-guide/age-of-empires-2.html'), psnUrl)
    );
  };

  const open = async (fixture: string, url: string, showGamertagNation = true): Promise<void> => {
    setHtml(fixture, { url });
    if (!document.querySelector('.main aside')) {
      document.body.insertAdjacentHTML('beforeend', '<div class="main"><aside><section></section></aside></div>');
    }
    setSettings({
      'game.extraGuides.showGamertagNationGuides': showGamertagNation,
      'game.extraGuides.showPsnProfilesGuides': true
    });
    const opening = importGuides();
    onTestFinished(async () => (await opening)());
    await opening;
  };

  const row = (id: string): Element => required(find(`a.title[href^="/a${id}/"]`).closest('li'));
  const countText = (id: string): string => find('.info > span > a', row(id)).textContent.trim();
  const warnings = (id: string): (string | null)[] =>
    [...row(id).querySelectorAll(`.${styles.guideCountsChoose} a`)].map((mark) => mark.getAttribute('aria-label'));
  // The count on the achievement's own page
  const count = (): string => find('.ach-panel .info > span.lock > a').textContent.trim();

  let realCache = (): void => undefined;
  beforeEach(() => {
    realCache = emptyMemoizedFetches();
  });

  test("should read the achievements sharing a title from the game's achievements page, and nothing from another page", () => {
    expect(readSharedTitles(readFixtureDocument(list))).toEqual(sharing);
    expect(readSharedTitles(new DOMParser().parseFromString('<main></main>', 'text/html'))).toBeNull();
  });

  test.each([
    { name: 'open', view: list, url: listUrl, titles: sharing },
    {
      name: "open on a gamer's progress, set to All",
      view: '@ta-x-test-views/game-achievements/won-with-dlc.html',
      url: `${opusUrl}?gamerid=96119`,
      titles: []
    },
    {
      name: 'open, for a game with no DLC to choose',
      view: '@ta-x-test-views/game-achievements/lego-pirates.html',
      url: 'https://www.trueachievements.com/game/LEGO-Pirates-of-the-Caribbean/achievements',
      titles: []
    }
  ])(
    "should read the game's achievements page rather than fetch it while it's $name",
    async ({ view, url, titles }) => {
      const asked = answerList();
      setHtml(view, { url });

      await expect(loadSharedTitles()).resolves.toEqual(titles);
      expect(asked).toEqual([]);
    }
  );

  test("should keep the open achievements page's titles for the game's other pages", async () => {
    realCache();
    const asked = answerList();
    setHtml(list, { url: `${listUrl}?gamerid=96119` });
    await loadSharedTitles();
    await vi.waitFor(async () =>
      expect(await taxFetch.memoizedFetches.get(`${listUrl}#shared-titles`)).toBe(JSON.stringify(sharing))
    );

    setHtml(achievementPage, { url: achievementUrl });
    await expect(loadSharedTitles()).resolves.toEqual(sharing);
    expect(asked).toEqual([]);
  });

  test('should read the open achievements page only once the whole list is there', async () => {
    const asked = answerList();
    setHtml(list, { url: listUrl });
    const parsed = stillParsing();
    const dlcList = required(row(dlc).parentElement);
    const place = document.createComment('');
    dlcList.replaceWith(place);
    const loading = loadSharedTitles();
    await tick();

    place.replaceWith(dlcList);
    parsed();
    await expect(loading).resolves.toEqual(sharing);
    expect(asked).toEqual([]);
  });

  // The list as the DLC choice saved to the account leaves it, at its plain address too: checked in place of All, with
  // the Return of Rome DLC's achievement gone
  const cutShort = (page: Document, choice = 'optNoDLC'): Document => {
    required(find(`a.title[href^="/a${dlc}/"]`, page).closest('li')).remove();
    find('#optAllDLC', page).removeAttribute('checked');
    find(`#${choice}`, page).setAttribute('checked', 'checked');
    return page;
  };
  const listCutShort = (): Response => new Response(cutShort(readFixtureDocument(list)).documentElement.outerHTML);

  test.each([
    { name: 'it filtered', view: list, url: `${listUrl}?gamerid=96119&filter=1`, address: listUrl },
    {
      name: 'it set to Not Won',
      view: '@ta-x-test-views/game-achievements/won-with-dlc-not-won-status.html',
      url: opusUrl,
      address: opusUrl
    },
    {
      name: "it cut short by the account's saved DLC choice",
      view: list,
      url: listUrl,
      address: listUrl,
      change: (): unknown => cutShort(document)
    },
    {
      name: "the game's DLC page",
      view: '@ta-x-test-views/game-dlc/won.html',
      url: 'https://www.trueachievements.com/game/Gears-of-War-Judgment/dlc',
      address: 'https://www.trueachievements.com/game/Gears-of-War-Judgment/achievements'
    }
  ])(
    'should fetch the achievements page, and keep only that, while the page open is $name, as it lists only some',
    async ({ view, url, address, change }) => {
      const asked = answerList();
      const keep = vi.spyOn(taxFetch.memoizedFetches, 'set');
      setHtml(view, { url });
      change?.();

      await expect(loadSharedTitles()).resolves.toEqual(sharing);
      expect(asked).toEqual([`signed out: ${address}`]);
      expect(keep).toHaveBeenCalledExactlyOnceWith(
        `${address}#shared-titles`,
        JSON.stringify(sharing),
        expect.any(Date)
      );
    }
  );

  test('should fetch the achievements page when the open one lists nothing', async () => {
    const asked = answerList();
    setHtml(list, { url: listUrl });
    document.querySelectorAll('ul.ach-panels').forEach((rows) => rows.remove());

    await expect(loadSharedTitles()).resolves.toEqual(sharing);
    expect(asked).toEqual([`signed out: ${listUrl}`]);
  });

  test.each([
    { choice: 'Owned', id: 'optDLCIOwn' },
    { choice: 'None', id: 'optNoDLC' }
  ])("should read nothing from a list the account's saved DLC choice of $choice cuts short", ({ id }) => {
    expect(readSharedTitles(cutShort(readFixtureDocument(list), id))).toBeNull();
  });

  test('should ask for the list once a day, whatever DLC choice the account has saved, though a visit finds it cut short', async () => {
    realCache();
    const asked = answerList({ signedIn: listCutShort });
    setHtml(achievementPage, { url: achievementUrl });
    await expect(loadSharedTitles()).resolves.toEqual(sharing);

    // The visit, after which what's kept from the page is read from it afresh (maintenance)
    setHtml(list, { url: listUrl });
    await taxFetch.refreshMemoizedExtracts(listUrl, cutShort(document));
    await expect(loadSharedTitles()).resolves.toEqual(sharing);

    setHtml(achievementPage, { url: achievementUrl });
    await expect(loadSharedTitles()).resolves.toEqual(sharing);
    expect(asked).toEqual([`signed out: ${listUrl}`]);
  });

  test.each([
    { answer: 'is refused', signedOut: refused },
    { answer: "can't be reached", signedOut: unreachable },
    { answer: 'lists nothing', signedOut: noList }
  ])('should ask for the list signed in when the one signed out $answer, and keep that', async ({ signedOut }) => {
    realCache();
    const asked = answerList({ signedOut });
    setHtml(achievementPage, { url: achievementUrl });

    await expect(loadSharedTitles()).resolves.toEqual(sharing);
    await expect(loadSharedTitles()).resolves.toEqual(sharing);
    expect(asked).toEqual([`signed out: ${listUrl}`, `signed in: ${listUrl}`]);
  });

  test("should say the titles are unread while the list signed out can't be had and the one signed in is cut short, asking again on the next page", async () => {
    realCache();
    vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    const signedOut = vi.fn(listResponse).mockImplementationOnce(refused);
    const asked = answerList({ signedOut, signedIn: listCutShort });
    setHtml(achievementPage, { url: achievementUrl });

    await expect(loadSharedTitles()).resolves.toBe('unread');
    await expect(loadSharedTitles()).resolves.toEqual(sharing);
    expect(asked).toEqual([`signed out: ${listUrl}`, `signed in: ${listUrl}`, `signed out: ${listUrl}`]);
  });

  test.each([
    { answer: "can't be read", list: unreachable },
    { answer: 'lists none', list: noList }
  ])('should say the titles are unread where the achievements page $answer', async ({ list: answer }) => {
    vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    answerList({ signedOut: answer, signedIn: answer });
    setHtml(achievementPage, { url: achievementUrl });

    await expect(loadSharedTitles()).resolves.toBe('unread');
  });

  test("should count PSNProfiles' guide for the achievement it describes alone, and Gamertag Nation's for neither, offering it on both", async () => {
    const asked = answerList();
    linkGuides();
    await open(list, listUrl);

    expect([countText(base), countText(dlc)]).toEqual(['6 guides', '1 guide']);
    const warning = "Gamertag Nation has 1 guide titled Persian Victory: choose this achievement's on its page";
    expect([warnings(base), warnings(dlc)]).toEqual([[warning], [warning]]);
    expect(asked).toEqual([]);
  });

  test("should offer Gamertag Nation's guide on the achievement's page, adding it once linked, and taking it off again", async () => {
    answerList();
    linkGuides();
    await open(achievementPage, achievementUrl);
    const { solutions } = guideSitePanel('gamertag-nation');
    const button = (): HTMLElement =>
      find(`.${styles.guideChoices} a[role="button"]`, find(guideSiteTabPanel('gamertag-nation')));

    expect([count(), button().textContent.trim(), solutions().length]).toEqual(['6 guides', 'Link this guide', 1]);

    click(button());
    await vi.waitFor(() => expect(count()).toBe('7 guides'));
    expect(button().textContent.trim()).toBe('Choose again');

    click(button());
    await vi.waitFor(() => expect(count()).toBe('6 guides'));
  });

  test('should show the section after a second while the achievements page is slow to answer, the guide that needs it joining once it does', async () => {
    useFakeTimers();
    const asked = Promise.withResolvers<void>();
    const answer = Promise.withResolvers<Response>();
    const request = vi.spyOn(taxFetch, 'fetchSignedOut').mockImplementation(() => {
      asked.resolve();
      return answer.promise;
    });
    linkGuides();
    const opened = open(achievementPage, achievementUrl);
    // Even if this fails part-way, or the next test would share the request
    onTestFinished(() => answer.resolve(listResponse()));
    const shown = (style: string): number => document.querySelectorAll(`.${style}`).length;

    await asked.promise;
    await vi.advanceTimersByTimeAsync(999);
    expect(await outcome(opened)).toEqual({ settled: false });
    await vi.advanceTimersByTimeAsync(1);
    expect(await outcome(opened)).toEqual({ settled: true });

    // PSNProfiles' guide describes this achievement. Gamertag Nation's describes none, so it needs the page
    await vi.waitFor(() => expect(count()).toBe('6 guides'));
    expect([shown(styles.importGuides), shown(styles.guideChoices)]).toEqual([1, 0]);

    answer.resolve(listResponse());
    await vi.waitFor(() => expect(shown(styles.guideChoices)).toBe(1));
    expect(request.mock.calls.map(([url]) => url)).toEqual([listUrl]);
  });

  test("should not fetch the achievements page while no page has a guide, and read it once one's imported", async () => {
    const asked = answerList();
    openTab();
    // Filtered, so its titles would have to be fetched
    await open(list, `${listUrl}?filter=1`);
    expect(asked).toEqual([]);

    guideSitePanel('gamertag-nation').submit(gtnUrl);
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
    handOverImportedGuides(gtnUrl, gtnGuides());

    await vi.waitFor(() => expect(warnings(base)).toHaveLength(1));
    expect(countText(base)).toBe('5 guides');
    expect(asked).toEqual([`signed out: ${listUrl}`]);
  });

  // Neither page open could give the titles, so they'd have to be fetched
  test.each([
    {
      name: "the only guide's site is turned off",
      view: list,
      url: `${listUrl}?filter=1`,
      showGamertagNation: false
    },
    {
      name: 'the only guide is for an achievement with another title',
      view: '@ta-x-test-views/achievement-page/aztec-victory.html',
      url: 'https://www.trueachievements.com/a287371/aztec-victory-achievement',
      showGamertagNation: true
    }
  ])('should not fetch the achievements page while $name', async ({ view, url, showGamertagNation }) => {
    const asked = answerList();
    setGuideLinks('gameAchievementsGamertagNationGuideUrl', game, [gtnUrl]);
    handOverImportedGuides(
      gtnUrl,
      gtnGuides().filter(({ title }) => title === 'Persian Victory')
    );

    await open(view, url, showGamertagNation);
    expect(asked).toEqual([]);
  });
});
