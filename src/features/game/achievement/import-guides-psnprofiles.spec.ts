import { AchievementsRegex } from '@ta-x-site';
import { click, find, openTab, readFixtureDocument, setHtml, setSettings, tick } from '@ta-x-test';

import { importGuides, getPsnProfilesGuides, handOverImportedGuides } from '../extra-guides';
import { guideSitePanel } from '../extra-guides/guide-site-panel.spec-helpers';
import { getGuideLinks, setGuideLinks } from '../shared';
import { guideLinkSelectors } from '../shared/guide-sites/guide-links.spec-helpers';
import { movesFrom } from '../shared/guide-sites/keep-in-place.spec-helpers';

describe('game/achievement import guides: PSNProfiles', () => {
  const setting = 'gameAchievementsPsnProfilesGuideUrl';
  const guideUrl = 'https://psnprofiles.com/guide/24224-tunic-trophy-guide';
  // A guide is saved by its id alone, under the www. address every guide site's links are kept under
  const savedLink = 'https://www.psnprofiles.com/guide/24224/';

  // The guides our script reads in Tio__Zer0's Tunic trophy guide on PSNProfiles
  const guidePageGuides = () =>
    getPsnProfilesGuides(readFixtureDocument('@ta-x-test-views/psnprofiles-guide/tunic.html'), guideUrl);

  const { panel, rows, button, submit, solutions } = guideSitePanel('psnprofiles');

  // A Stick!, an achievement in Tunic
  const openAchievement = async (): Promise<void> => {
    setHtml('@ta-x-test-views/achievement-page/tunic.html');
    setSettings({ 'game.extraGuides.showPsnProfilesGuides': true });
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(true);

    onTestFinished(await importGuides());
  };

  test('should ask for a trophy guide, save it by its id and read it in a tab', async () => {
    openTab();
    await openAchievement();

    // The game's trophy list isn't a guide
    submit('https://psnprofiles.com/trophies/18334-tunic');
    await tick();
    expect(getGuideLinks(setting, 'Tunic')).toEqual([]);
    expect(GM_openInTab).not.toHaveBeenCalled();

    submit(guideUrl);

    expect(getGuideLinks(setting, 'Tunic')).toEqual([savedLink]);
    await vi.waitFor(() =>
      expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(savedLink, {
        active: false,
        insert: true,
        setParent: true
      })
    );
    expect(find('span', rows()[0]).textContent).toBe('Importing…');
  });

  test("should link another author's guide beside the first, and the same guide only once however it's written", async () => {
    setGuideLinks(setting, 'Tunic', [savedLink]);
    openTab();
    await openAchievement();
    const addAnother = async (url: string): Promise<void> => {
      click(find(guideLinkSelectors.addLink, panel()));
      await vi.waitFor(() => expect(button().value).toBe('Add'));
      submit(url);
      await tick();
    };

    await addAnother('https://www.psnprofiles.com/guide/24224');
    await addAnother('https://psnprofiles.com/guide/24344-tunic-trophy-guide');

    expect(getGuideLinks(setting, 'Tunic')).toEqual([savedLink, 'https://www.psnprofiles.com/guide/24344/']);
  });

  // One import at a time, so one guide tab is open and the list's one message is about it
  test("should import a second guide once the first's is read, its row waiting till then", async () => {
    const secondLink = 'https://www.psnprofiles.com/guide/24344/';
    setGuideLinks(setting, 'Tunic', [savedLink, secondLink]);
    const firstTab = openTab();
    openTab();
    await openAchievement();

    click(find(guideLinkSelectors.importLink, rows()[0]));
    click(find(guideLinkSelectors.importLink, rows()[1]));

    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(savedLink, expect.anything()));
    expect(rows().map((row) => find('span', row).textContent)).toEqual(['Importing…', 'Waiting…']);

    handOverImportedGuides(savedLink, guidePageGuides());

    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenLastCalledWith(secondLink, expect.anything()));
    expect(firstTab.close).toHaveBeenCalledOnce();
    expect(rows().map((row) => find('span', row).textContent)).toEqual(['2 guides', 'Importing…']);
  });

  // Turning the site off takes its tab away: what waited isn't imported, and on again, a new import of it runs
  describe('with the site turned off while a guide waits its turn', () => {
    const secondLink = 'https://www.psnprofiles.com/guide/24344/';
    const turnSite = async (on: boolean): Promise<void> => {
      setSettings({ 'game.extraGuides.showPsnProfilesGuides': on });
      await tick();
    };

    // Both guides queued: the first importing, the second waiting its turn
    const queueBoth = async (): Promise<void> => {
      setGuideLinks(setting, 'Tunic', [savedLink, secondLink]);
      openTab();
      openTab();
      await openAchievement();
      click(find(guideLinkSelectors.importLink, rows()[0]));
      click(find(guideLinkSelectors.importLink, rows()[1]));
      await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
    };

    test('should open no tab for the guide that waited', async () => {
      await queueBoth();
      await turnSite(false);
      handOverImportedGuides(savedLink, guidePageGuides());
      await tick();
      await tick();

      expect(GM_openInTab).toHaveBeenCalledOnce();
    });

    test('should import it when Import is clicked once the site is on again, its row showing it', async () => {
      await queueBoth();
      await turnSite(false);
      await turnSite(true);
      click(find(guideLinkSelectors.importLink, rows()[1]));
      handOverImportedGuides(savedLink, guidePageGuides());

      await vi.waitFor(() => expect(GM_openInTab).toHaveBeenLastCalledWith(secondLink, expect.anything()));
      expect(find('span', rows()[1]).textContent).toBe('Importing…');
    });
  });

  // The user opened the waiting guide's page themselves, which read it
  test('should open no tab for a waiting guide read in the meantime, showing what was read at its turn', async () => {
    const secondLink = 'https://www.psnprofiles.com/guide/24344/';
    setGuideLinks(setting, 'Tunic', [savedLink, secondLink]);
    openTab();
    await openAchievement();
    click(find(guideLinkSelectors.importLink, rows()[0]));
    click(find(guideLinkSelectors.importLink, rows()[1]));
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());

    handOverImportedGuides(secondLink, guidePageGuides());
    handOverImportedGuides(savedLink, guidePageGuides());

    await vi.waitFor(() =>
      expect(rows().map((row) => find('span', row).textContent)).toEqual(['2 guides', '2 guides'])
    );
    expect(GM_openInTab).toHaveBeenCalledOnce();
  });

  // Each site takes its own turns: a guide stuck on one site's bot check doesn't hold up another site's
  test("should import another site's guide page at once, not waiting behind PSNProfiles'", async () => {
    const xboxGuide = 'https://www.xboxachievements.com/game/tunic/guide/';
    const xbox = guideSitePanel('xbox-achievements');
    setGuideLinks(setting, 'Tunic', [savedLink]);
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Tunic', [xboxGuide]);
    setSettings({ 'game.extraGuides.showXboxAchievementGuides': true });
    openTab();
    openTab();
    await openAchievement();

    click(find(guideLinkSelectors.importLink, rows()[0]));
    click(find(guideLinkSelectors.importLink, xbox.rows()[0]));

    await vi.waitFor(() =>
      expect(vi.mocked(GM_openInTab).mock.calls.map(([url]) => url)).toEqual([savedLink, xboxGuide])
    );
    expect([find('span', rows()[0]).textContent, find('span', xbox.rows()[0]).textContent]).toEqual([
      'Importing…',
      'Importing…'
    ]);
  });

  test('should not import a guide removed while it waits its turn', async () => {
    const secondLink = 'https://www.psnprofiles.com/guide/24344/';
    setGuideLinks(setting, 'Tunic', [savedLink, secondLink]);
    openTab();
    await openAchievement();

    click(find(guideLinkSelectors.importLink, rows()[0]));
    click(find(guideLinkSelectors.importLink, rows()[1]));
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
    click(find(guideLinkSelectors.removeLink, rows()[1]));

    handOverImportedGuides(savedLink, guidePageGuides());

    await vi.waitFor(() => expect(find('span', rows()[0]).textContent).toBe('2 guides'));
    await tick();
    expect(GM_openInTab).toHaveBeenCalledOnce();
    expect(getGuideLinks(setting, 'Tunic')).toEqual([savedLink]);
  });

  // A guide per author, each linked: one shows at a time, with the site's pagination in its top bar
  test("should show each linked guide's solution one at a time, paging between them in the links' order", async () => {
    const secondLink = 'https://www.psnprofiles.com/guide/24344/';
    handOverImportedGuides(savedLink, guidePageGuides());
    handOverImportedGuides(
      secondLink,
      guidePageGuides().map((guide) => ({ ...guide, author: 'Another author' }))
    );
    setGuideLinks(setting, 'Tunic', [secondLink, savedLink]);
    await openAchievement();
    const author = (): string => find('a', solutions()[0]).textContent.trim();
    const pages = (): string[] =>
      [...document.querySelectorAll('.ta-x-achievement-guide + article ul.pagination a')].map(
        (page) => page.getAttribute('aria-label') ?? ''
      );

    expect(solutions()).toHaveLength(1);
    expect(author()).toBe('Another author');
    expect(pages()).toEqual([
      'Previous PSNProfiles guide',
      'PSNProfiles guide 1 of 2',
      'PSNProfiles guide 2 of 2',
      'Next PSNProfiles guide'
    ]);

    click(find('a[aria-label="PSNProfiles guide 2 of 2"]'));

    await vi.waitFor(() => expect(author()).toBe('Tio__Zer0'));
    expect(pages()).toEqual([
      'Previous PSNProfiles guide',
      'PSNProfiles guide 1 of 2',
      'PSNProfiles guide 2 of 2',
      'Next PSNProfiles guide'
    ]);
  });

  // The guide below it changes height, and the browser would hold something else still
  test('should keep the pagination where it was clicked when the next guide is shown', async () => {
    handOverImportedGuides(savedLink, guidePageGuides());
    handOverImportedGuides('https://www.psnprofiles.com/guide/24344/', guidePageGuides());
    setGuideLinks(setting, 'Tunic', [savedLink, 'https://www.psnprofiles.com/guide/24344/']);
    await openAchievement();
    const scrollBy = movesFrom('.ta-x-achievement-guide + article > .info', 400, 650);

    click(find('a[aria-label="PSNProfiles guide 2 of 2"]'));

    await vi.waitFor(() => expect(scrollBy.mock.calls).toEqual([[0, 250]]));
  });

  test("should show the trophy's guide above the site's solutions, by its author, with the site's icon", async () => {
    handOverImportedGuides(savedLink, guidePageGuides());
    setGuideLinks(setting, 'Tunic', [savedLink]);

    await openAchievement();

    expect(rows().map((row) => find('span', row).textContent)).toEqual(['2 guides']);
    expect(solutions()).toHaveLength(1);
    const solution = solutions()[0];
    expect(solution.closest('li')).toBe(document.querySelector('ul.posts > li'));
    // How a solution shows its link and info is guideSolutionPost's (guide-posts.spec checks them)
    expect(find('a', solution).textContent.trim()).toBe('Tio__Zer0');
    expect(find('svg', solution).getAttribute('class')).toBe('ta-x-psnprofiles-icon');
    expect(find('.body', solution.closest('li')).textContent.trim()).toMatch(
      /^The first trophy to be unlocked in the game/
    );
  });
});
