import { AchievementsRegex } from '@ta-x-site';
import { settings } from '@ta-x-storage';
import {
  changeSettingLive,
  click,
  expectAppliesLive,
  find,
  openTab,
  readFixture,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  stubPageFetch,
  tick,
  useFakeTimers,
  withoutUniqueIds
} from '@ta-x-test';

import { handOverRelatedGuides, importGuides } from '../extra-guides';
import { guideSitePanel, guideSiteTabPanel } from '../extra-guides/guide-site-panel.spec-helpers';
import { importedGuides } from '../extra-guides/imported-guides';
import { getRelatedGuides, readRelatedGuides, readRelatedRows, relatedSection } from '../extra-guides/related-guides';
import { giveUpImportAfter, guideSitesStyles, slowImportAfter } from '../shared';
import { importTabFor } from '../shared/guide-sites/guide-links.spec-helpers';

describe('game/achievement import guides: related guides', () => {
  const pageUrl = 'https://www.trueachievements.com/a355467/a-friendship-resurrected-achievement';
  const xboxOneUrl = 'https://www.trueachievements.com/a195089/a-friendship-resurrected-achievement';
  const ps4Url = 'https://www.truetrophies.com/t94736/a-friendship-resurrected-trophy';

  // The achievement's page, for its late side column's Related Achievements and Trophies rows (the same on both), and
  // its versions' pages on TrueAchievements, as the site answers them
  const pages: Record<string, string> = {
    '?sbonly=1': '@ta-x-test-views/achievement-page/a-friendship-resurrected.html',
    '/a179383/': '@ta-x-test-views/achievement-page/related-solutions.html',
    '/a195089/': '@ta-x-test-views/achievement-page/related-solutions-xbox-one.html'
  };
  const stubSite = () =>
    stubPageFetch((input) => {
      const url = input instanceof Request ? input.url : input.toString();
      const path = Object.entries(pages).find(([part]) => url.includes(part))?.[1];
      return path ? Promise.resolve(new Response(readFixture(path))) : Promise.reject(new Error(`unexpected ${url}`));
    });

  const { solutions } = guideSitePanel('trueachievements');
  const tabPanel = (siteId: string): Element | null => document.querySelector(guideSiteTabPanel(siteId));
  // A sister site's versions with guides, as its tab lists them: each one's name and its Import link or guide count
  const versions = (siteId: string): string[][] =>
    [...find(guideSiteTabPanel(siteId)).querySelectorAll('ul > li')].map((row) => [
      find('a', row).textContent,
      find('span', row).textContent
    ]);
  const importVersion = (siteId: string, name: string): void => {
    const row = [...find(guideSiteTabPanel(siteId)).querySelectorAll('ul > li')].find(
      (item) => find('a', item).textContent === name
    );
    click(find('a[role="button"]', row ?? null));
  };

  // A Friendship Resurrected, an achievement in Grand Theft Auto V, with its late side column (and so its Related
  // section) already added, or (lateSideColumn false) not yet
  const openAchievement = async (on: Record<string, boolean>, { lateSideColumn = true } = {}): Promise<() => void> => {
    setHtml('@ta-x-test-views/achievement-page/a-friendship-resurrected.html', { url: pageUrl });
    if (!lateSideColumn) {
      required(relatedSection(document)).remove();
    }
    setSettings(on);
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(true);

    const stop = await importGuides();
    onTestFinished(stop);
    return stop;
  };

  // Long enough for the script to have read what it asked for of the versions' stored guides
  const storedGuidesRead = async (): Promise<void> => {
    await Promise.all(readRelatedRows(document, location.href).map(({ href }) => getRelatedGuides(href)));
    await tick();
  };

  const allOn = {
    'game.extraGuides.showRelatedTrueAchievementsGuides': true,
    'game.extraGuides.showRelatedTrueTrophiesGuides': true,
    'game.extraGuides.showRelatedTrueSteamAchievementsGuides': true
  };

  test('should show no sister site tab, and read no side column, with every one turned off', async () => {
    const pageFetch = stubSite();
    useFakeTimers();
    // Without its side column, so reading it would fetch it, once its wait for the site's was over
    await openAchievement({}, { lateSideColumn: false });
    await vi.advanceTimersByTimeAsync(20_000);

    expect(tabPanel('trueachievements')).toBeNull();
    expect(tabPanel('truetrophies')).toBeNull();
    expect(tabPanel('truesteamachievements')).toBeNull();
    expect(pageFetch).not.toHaveBeenCalled();
  });

  test("should list each site's versions with guides from the page's side column, fetching nothing till one is imported", async () => {
    const pageFetch = stubSite();
    await openAchievement(allOn);

    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));
    expect(versions('trueachievements')).toEqual([
      ['Grand Theft Auto V (Xbox 360)', 'Import'],
      ['Grand Theft Auto V (Xbox One)', 'Import'],
      ['Grand Theft Auto V (JP) (Xbox One)', 'Import']
    ]);
    expect(versions('truetrophies')).toEqual([['Grand Theft Auto V (PS4)', 'Import']]);
    expect(versions('truesteamachievements')).toEqual([
      ['Grand Theft Auto V (PC)', 'Import'],
      ['Grand Theft Auto V Enhanced (PC)', 'Import']
    ]);
    expect(pageFetch).not.toHaveBeenCalled();
    expect(solutions()).toEqual([]);
  });

  test('should order the sister sites among the guide sites, every one on', async () => {
    stubSite();
    await openAchievement({
      ...allOn,
      'game.extraGuides.showXboxAchievementGuides': true,
      'game.extraGuides.showPlaystationTrophyGuides': true,
      'game.extraGuides.showGamertagNationGuides': true,
      'game.extraGuides.showPsnProfilesGuides': true
    });
    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));

    const tabBar = find(`[role="tab"][aria-controls="${find(guideSiteTabPanel('trueachievements')).id}"]`).closest(
      '[role="tablist"]'
    );
    expect([...required(tabBar).querySelectorAll('[role="tab"]')].map((tab) => tab.textContent)).toEqual([
      'TrueAchievements',
      'Xbox Achievements',
      'Gamertag Nation',
      'TrueTrophies',
      'Playstation Trophies',
      'PSNProfiles',
      'TrueSteamAchievements'
    ]);
  });

  test('should add the TrueAchievements tab with its versions on, take it away exactly off, and add it again', async () => {
    stubSite();
    await openAchievement({});
    const page = (): string => withoutUniqueIds(document.body.innerHTML);

    // The tab lists its versions once their stored guides are read, as turning the site on reads them
    await expectAppliesLive(settings.game.extraGuides.showRelatedTrueAchievementsGuides, page, storedGuidesRead);

    expect(versions('trueachievements')).toHaveLength(3);
  });

  test('should wait for the site to add its late side column, then read the versions from it', async () => {
    const pageFetch = stubSite();
    await openAchievement(allOn, { lateSideColumn: false });
    await tick();
    expect(find('p.small', tabPanel('trueachievements')).textContent).toBe("Reading the achievement's versions…");

    const aside = find('.main aside');
    aside.append(
      required(relatedSection(readFixtureDocument(pages['?sbonly=1']))),
      find('section.follow-us', readFixtureDocument('@ta-x-test-views/achievement-page/with-solutions.html'))
    );

    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));
    expect(versions('truetrophies')).toHaveLength(1);
    expect(pageFetch).not.toHaveBeenCalled();
  });

  test("should fetch the late side column itself when the site's never comes", async () => {
    const pageFetch = stubSite();
    useFakeTimers();
    await openAchievement(allOn, { lateSideColumn: false });

    // Its whole wait for the site's at once: a second per try, with waitFor's pause after each, takes half of waitFor's
    // own one-second limit, and all of it on a busy machine
    await vi.advanceTimersByTimeAsync(10_000);
    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));
    expect(pageFetch).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('?sbonly=1'), undefined);
  });

  test("should show a site's imported versions as one solution, the highest scored first, saying which version it came from", async () => {
    stubSite();
    await openAchievement({ 'game.extraGuides.showRelatedTrueAchievementsGuides': true });
    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));

    importVersion('trueachievements', 'Grand Theft Auto V (Xbox 360)');
    await vi.waitFor(() => expect(versions('trueachievements')[0][1]).toBe('3 guides'));
    importVersion('trueachievements', 'Grand Theft Auto V (Xbox One)');
    await vi.waitFor(() => expect(versions('trueachievements')[1][1]).toBe('2 guides'));

    // Xbox One's first guide (101 up, 5 down) beats Xbox 360's best (42 up, 8 down), though Xbox 360 is listed first
    const [best] = readRelatedGuides(readFixtureDocument(pages['/a195089/']), xboxOneUrl);

    expect(solutions()).toHaveLength(1);
    const [solution] = solutions();
    expect(find('.info', solution).textContent).toBe(
      'The guide was imported from Grand Theft Auto V (Xbox One) - TrueAchievements.com'
    );
    // Who wrote it, linking to their page on the sister site
    const author = find('.gamer > a', solution.closest('li'));
    expect([author.textContent, author.getAttribute('href')]).toEqual([
      'Gamer 1',
      'https://www.trueachievements.com/gamer/Gamer+1'
    ]);
    expect(solution.closest('li')?.innerHTML).toContain(best.guide.slice(0, 80));
    expect(find('[aria-current="true"]', solution.closest('li')).getAttribute('aria-label')).toBe(
      'TrueAchievements guide 1 of 5'
    );
  });

  // Import goes from under the focus as the version starts importing: its status, read out as it changes, takes it
  test('should read a TrueTrophies version in a tab of its own, asking only that page for its guides', async () => {
    stubSite();
    const tab = openTab();
    await openAchievement({ 'game.extraGuides.showRelatedTrueTrophiesGuides': true });
    await vi.waitFor(() => expect(versions('truetrophies')).toHaveLength(1));
    const status = find(`${guideSiteTabPanel('truetrophies')} ul > li > span`);
    expect(status.getAttribute('aria-live')).toBe('polite');

    importVersion('truetrophies', 'Grand Theft Auto V (PS4)');

    await vi.waitFor(() =>
      expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(importTabFor(ps4Url), {
        active: false,
        insert: true,
        setParent: true
      })
    );
    expect(versions('truetrophies')).toEqual([['Grand Theft Auto V (PS4)', 'Importing…']]);
    expect(document.activeElement).toBe(status);
    expect(JSON.parse(String(GM_getValue('gameAchievementsRelatedGuideUrl')))).toEqual([
      ['Grand-Theft-Auto-V', [`${ps4Url}/`]]
    ]);

    handOverRelatedGuides(
      readFixtureDocument('@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html'),
      ps4Url
    );

    await vi.waitFor(() => expect(versions('truetrophies')).toEqual([['Grand Theft Auto V (PS4)', '1 guide']]));
    expect(tab.close).toHaveBeenCalledOnce();
    expect(find('.info', solutions()[0]).textContent).toBe(
      'The guide was imported from Grand Theft Auto V (PS4) - TrueTrophies.com'
    );
  });

  test("should show each site's own guides only, with two sites' versions imported", async () => {
    stubSite();
    openTab();
    await openAchievement({
      'game.extraGuides.showRelatedTrueAchievementsGuides': true,
      'game.extraGuides.showRelatedTrueTrophiesGuides': true
    });
    await vi.waitFor(() => expect(versions('truetrophies')).toHaveLength(1));

    importVersion('trueachievements', 'Grand Theft Auto V (Xbox 360)');
    importVersion('truetrophies', 'Grand Theft Auto V (PS4)');
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
    handOverRelatedGuides(
      readFixtureDocument('@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html'),
      ps4Url
    );

    await vi.waitFor(() => expect(solutions()).toHaveLength(2));
    expect(solutions().map((solution) => find('.info', solution).textContent)).toEqual([
      'The guide was imported from Grand Theft Auto V (Xbox 360) - TrueAchievements.com',
      'The guide was imported from Grand Theft Auto V (PS4) - TrueTrophies.com'
    ]);
  });

  test('should remove an imported version as a guide link is removed: Import again, its solutions gone, its guides forgotten', async () => {
    stubSite();
    await openAchievement({ 'game.extraGuides.showRelatedTrueAchievementsGuides': true });
    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));
    importVersion('trueachievements', 'Grand Theft Auto V (Xbox 360)');
    await vi.waitFor(() => expect(versions('trueachievements')[0][1]).toBe('3 guides'));

    click(find('a[title="Remove"]', tabPanel('trueachievements')));

    expect(versions('trueachievements')[0]).toEqual(['Grand Theft Auto V (Xbox 360)', 'Import']);
    expect(solutions()).toHaveLength(0);
    await vi.waitFor(async () =>
      expect(
        await importedGuides.get('https://www.trueachievements.com/a179383/a-friendship-resurrected-achievement/')
      ).toBeNull()
    );
    expect(JSON.parse(String(GM_getValue('gameAchievementsRelatedGuideUrl')))).toEqual([]);
  });

  // The site shows no count for a game the viewer hasn't played, so the panel gets one of its own
  test("should add every imported version's guides to the achievement's guide count, those of a site turned off and a version removed taken off", async () => {
    stubSite();
    openTab();
    const count = (): string | undefined =>
      document.querySelector('.ach-panel > .info a[href$="#oSolutions"]')?.textContent;
    await openAchievement({
      'game.extraGuides.showRelatedTrueAchievementsGuides': true,
      'game.extraGuides.showRelatedTrueTrophiesGuides': true
    });
    await vi.waitFor(() => expect(versions('truetrophies')).toHaveLength(1));
    expect(count()).toBeUndefined();

    importVersion('trueachievements', 'Grand Theft Auto V (Xbox 360)');
    await vi.waitFor(() => expect(count()).toBe('3 guides'));
    importVersion('trueachievements', 'Grand Theft Auto V (Xbox One)');
    await vi.waitFor(() => expect(count()).toBe('5 guides'));
    importVersion('truetrophies', 'Grand Theft Auto V (PS4)');
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
    handOverRelatedGuides(
      readFixtureDocument('@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html'),
      ps4Url
    );
    await vi.waitFor(() => expect(count()).toBe('6 guides'));

    setSettings({ 'game.extraGuides.showRelatedTrueTrophiesGuides': false });
    await vi.waitFor(() => expect(count()).toBe('5 guides'));

    click(find('a[title="Remove"]', tabPanel('trueachievements')));
    await vi.waitFor(() => expect(count()).toBe('2 guides'));
  });

  test("should keep a version's imported guides for the next visit", async () => {
    stubSite();
    await openAchievement({ 'game.extraGuides.showRelatedTrueAchievementsGuides': true });
    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));
    importVersion('trueachievements', 'Grand Theft Auto V (Xbox 360)');
    await vi.waitFor(() => expect(versions('trueachievements')[0][1]).toBe('3 guides'));

    await openAchievement({ 'game.extraGuides.showRelatedTrueAchievementsGuides': true });

    await vi.waitFor(() =>
      expect(versions('trueachievements')[0]).toEqual(['Grand Theft Auto V (Xbox 360)', '3 guides'])
    );
    expect(solutions()).toHaveLength(1);
  });
  // What a sister site's tab says above its versions while one imports, or once one failed
  const statusText = (siteId: string): string =>
    find(`.${guideSitesStyles.guideLinksStatus}`, tabPanel(siteId)).textContent.trim();

  test('should say where to look once a TrueTrophies import runs on, then give up, close its tab and offer Import again', async () => {
    stubSite();
    const tab = openTab();
    await openAchievement({ 'game.extraGuides.showRelatedTrueTrophiesGuides': true });
    await vi.waitFor(() => expect(versions('truetrophies')).toHaveLength(1));
    useFakeTimers();

    importVersion('truetrophies', 'Grand Theft Auto V (PS4)');
    await vi.waitFor(async () => {
      await vi.advanceTimersByTimeAsync(0);
      expect(GM_openInTab).toHaveBeenCalledOnce();
    });
    expect(statusText('truetrophies')).toContain("TrueTrophies doesn't let me fetch its guides");

    await vi.advanceTimersByTimeAsync(slowImportAfter);
    expect(statusText('truetrophies')).toBe(
      "This is taking a while: check the achievement's tab, or open the achievement's page yourself and close that tab."
    );
    expect(versions('truetrophies')).toEqual([['Grand Theft Auto V (PS4)', 'Importing…']]);

    await vi.advanceTimersByTimeAsync(giveUpImportAfter - slowImportAfter);
    await vi.waitFor(async () => {
      await vi.advanceTimersByTimeAsync(0);
      expect(versions('truetrophies')).toEqual([['Grand Theft Auto V (PS4)', 'Import']]);
    });
    expect(tab.close).toHaveBeenCalledOnce();
    expect(statusText('truetrophies')).toBe(
      "Nothing was read from the achievement's page. Import tries again, or open the achievement's page yourself, then reload this page."
    );
  });

  test('should give up on a TrueAchievements version whose page never answers, and offer Import again', async () => {
    const versionFetch = vi.fn<(signal?: AbortSignal | null) => void>();
    stubPageFetch((input, init) => {
      const url = input instanceof Request ? input.url : input.toString();
      if (url.includes('?sbonly=1')) {
        return Promise.resolve(new Response(readFixture(pages['?sbonly=1'])));
      }
      versionFetch(init?.signal);
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    });
    await openAchievement({ 'game.extraGuides.showRelatedTrueAchievementsGuides': true });
    await vi.waitFor(() => expect(versions('trueachievements')).toHaveLength(3));
    useFakeTimers();

    importVersion('trueachievements', 'Grand Theft Auto V (Xbox 360)');
    await vi.waitFor(async () => {
      await vi.advanceTimersByTimeAsync(0);
      expect(versionFetch).toHaveBeenCalledOnce();
    });
    expect(versions('trueachievements')[0]).toEqual(['Grand Theft Auto V (Xbox 360)', 'Importing…']);

    await vi.advanceTimersByTimeAsync(giveUpImportAfter);
    await vi.waitFor(async () => {
      await vi.advanceTimersByTimeAsync(0);
      expect(versions('trueachievements')[0]).toEqual(['Grand Theft Auto V (Xbox 360)', 'Import']);
    });
    expect(versionFetch.mock.calls[0][0]?.aborted).toBe(true);
    expect(statusText('trueachievements')).toBe("Nothing was read from the achievement's page. Import tries again.");
    expect(solutions()).toHaveLength(0);
  });

  test("should say the versions couldn't be read when the side column fails, rather than that none have guides", async () => {
    const pageFetch = stubPageFetch(() => Promise.resolve(new Response('', { status: 503 })));
    useFakeTimers();
    await openAchievement({ 'game.extraGuides.showRelatedTrueAchievementsGuides': true }, { lateSideColumn: false });

    // Its whole wait for the site's at once, as above
    await vi.advanceTimersByTimeAsync(10_000);
    await vi.waitFor(() =>
      expect(find('p.small', tabPanel('trueachievements')).textContent).toBe(
        "Couldn't read the achievement's versions. Reload the page to try again."
      )
    );
    expect(pageFetch).toHaveBeenCalledOnce();
    expect(solutions()).toHaveLength(0);
  });

  describe("importing both of a site's versions", () => {
    const steamStatuses = (): string[] => versions('truesteamachievements').map(([, status]) => status);

    // The first importing in its tab, the second waiting its turn. Its turn comes as the user closes the first's tab
    // before it hands anything over
    const importBoth = async (): Promise<{ stop: () => void; closeFirstTab: () => void }> => {
      stubSite();
      const firstTab = openTab();
      openTab();
      const stop = await openAchievement({ 'game.extraGuides.showRelatedTrueSteamAchievementsGuides': true });
      await vi.waitFor(() => expect(versions('truesteamachievements')).toHaveLength(2));
      versions('truesteamachievements').forEach(([name]) => importVersion('truesteamachievements', name));

      await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
      expect(steamStatuses()).toEqual(['Importing…', 'Waiting…']);

      return { stop, closeFirstTab: () => required(firstTab.onclose)() };
    };

    test('should import one at a time, the next one waiting its turn', async () => {
      const { closeFirstTab } = await importBoth();

      closeFirstTab();

      await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledTimes(2));
      expect(steamStatuses()).toEqual(['Import', 'Importing…']);
    });

    test('should not import the one waiting once its site is turned off, and offer Import again when it is back on', async () => {
      const { closeFirstTab } = await importBoth();

      await changeSettingLive(settings.game.extraGuides.showRelatedTrueSteamAchievementsGuides, false);
      await changeSettingLive(settings.game.extraGuides.showRelatedTrueSteamAchievementsGuides, true);
      expect(steamStatuses()).toEqual(['Importing…', 'Import']);
      closeFirstTab();

      await vi.waitFor(() => expect(steamStatuses()).toEqual(['Import', 'Import']));
      await storedGuidesRead();
      expect(GM_openInTab).toHaveBeenCalledOnce();
    });

    test("should keep the one waiting as another site's turned off", async () => {
      const { closeFirstTab } = await importBoth();

      await changeSettingLive(settings.game.extraGuides.showRelatedTrueTrophiesGuides, true);
      await changeSettingLive(settings.game.extraGuides.showRelatedTrueTrophiesGuides, false);
      expect(steamStatuses()).toEqual(['Importing…', 'Waiting…']);
      closeFirstTab();

      await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledTimes(2));
    });

    test('should not import the one waiting once the section is gone', async () => {
      const { stop, closeFirstTab } = await importBoth();

      stop();
      closeFirstTab();

      // The first's read as it ends, then the read its turn would bring
      await storedGuidesRead();
      await storedGuidesRead();
      expect(GM_openInTab).toHaveBeenCalledOnce();
    });
  });
});
