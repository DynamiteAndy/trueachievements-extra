import * as page from '@ta-x-page';
import { AchievementsRegex } from '@ta-x-site';
import { settings } from '@ta-x-storage';
import {
  click,
  expectAppliesLive,
  find,
  openTab,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  withoutUniqueIds
} from '@ta-x-test';
import { act } from 'preact/test-utils';

import { addAchievementLeaderboardLink, setGuideLinks } from '../shared';
import { guideLinkSelectors } from '../shared/guide-sites/guide-links.spec-helpers';

import * as guideMatches from './guide-matches';
import { getGamertagNationGuides, getReseroGuides } from './guide-pages';
import * as guideSiteLinks from './guide-site-links';
import { guideSitePanel, guideSiteTabPanel, stubSharedTitles } from './guide-site-panel.spec-helpers';
import { importGuides } from './import-guides';
import { handOverImportedGuides } from './imported-guides';
import { pickedGuides, pickGuide } from './picked-guides';
import styles from './styles';

import type { ImportedGuide } from './imported-guide';

// The guide count after each achievement's unlock date on the achievements and DLC pages, and in the achievement page's
// panel, includes the guides copied from the guide sites turned on
describe('game/extra-guides/guide-counts', () => {
  beforeEach(() => {
    stubSharedTitles();
  });

  const { extraGuides } = settings.game;
  const xboxUrl = 'https://www.xboxachievements.com/game/opus-castle/guide/';
  const psnUrls = [
    'https://psnprofiles.com/guide/1001-opus-castle-trophy-guide',
    'https://psnprofiles.com/guide/1002-opus-castle-dlc-guide'
  ];

  const pageHtml = (): string => withoutUniqueIds(document.body.innerHTML);
  // Each linking its own achievement on the site
  let links = 0;
  const guide = (title: string, text = '<p>Play it.</p>'): ImportedGuide => ({
    title,
    href: `https://www.xboxachievements.com/achievement/${(links += 1)}`,
    guide: text
  });

  // An achievement's row, or the achievement page's panel, and its guide link
  const rowOf = (title: string): Element =>
    required(
      [...document.querySelectorAll('li, .ach-panel')].find(
        (row) => row.querySelector(':scope > .title')?.textContent.trim() === title
      )
    );
  const guideLink = (title: string): HTMLAnchorElement => find<HTMLAnchorElement>('.info > span > a', rowOf(title));
  const linkText = (title: string): string => guideLink(title).textContent.trim();

  // prepare: changes the page before the guides are counted (two achievements given one title)
  const open = async (
    fixture: string,
    on: Record<string, boolean>,
    achievementPage = false,
    prepare = (): void => undefined
  ): Promise<void> => {
    setHtml(`@ta-x-test-views/${fixture}.html`);
    prepare();
    // The lists' fixtures keep only the lists: the section goes in the site's side column, as on the page
    if (!document.querySelector('.main aside')) {
      document.body.insertAdjacentHTML('beforeend', '<div class="main"><aside><section></section></aside></div>');
    }
    setSettings(Object.fromEntries(Object.entries(on).map(([name, value]) => [`game.extraGuides.${name}`, value])));
    vi.spyOn(AchievementsRegex.Test, 'achievementUrl').mockReturnValue(achievementPage);

    onTestFinished(await importGuides());
  };

  // Opus Castle: "Coming right towards you" has no guide on the site ("Add a guide"), "Old brother's secrets" has one
  const linkXboxGuides = (guides: ImportedGuide[]): void => {
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Opus-Castle', [xboxUrl]);
    handOverImportedGuides(xboxUrl, guides);
  };

  test("should add a site's copied guides to the counts on, and put the site's links back exactly off", async () => {
    linkXboxGuides([guide('Coming right towards you'), guide("Old brother's secrets")]);
    await open('game-achievements/won-with-dlc', {});
    const before = guideLink('Coming right towards you').outerHTML;

    await expectAppliesLive(extraGuides.showXboxAchievementGuides, pageHtml);

    expect(linkText("Old brother's secrets")).toBe('2 guides');
    // "Add a guide" becomes the count, linked to the solutions the copied guide shows in, as the site's counts are
    const added = guideLink('Coming right towards you');
    expect([added.textContent, added.getAttribute('href'), added.title]).toEqual([
      '1 guide',
      '/a374829/coming-right-towards-you-achievement#oSolutions',
      'How to unlock the Coming right towards you achievement'
    ]);

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': false });
    await vi.waitFor(() => expect(guideLink('Coming right towards you').outerHTML).toBe(before));
  });

  test("should add up every site's guides that's on, each linked page's, and leave the others alone", async () => {
    linkXboxGuides([guide("Old brother's secrets"), guide('Punch in the face', '')]);
    setGuideLinks('gameAchievementsPsnProfilesGuideUrl', 'Opus-Castle', psnUrls);
    handOverImportedGuides(psnUrls[0], [guide("Old brother's secrets")]);
    handOverImportedGuides(psnUrls[1], [guide("Old brother's secrets")]);

    await open('game-achievements/won-with-dlc', { showXboxAchievementGuides: true, showPsnProfilesGuides: true });

    expect(linkText("Old brother's secrets")).toBe('4 guides');
    // A guide with no content isn't shown, so isn't counted
    expect(linkText('Punch in the face')).toBe('1 guide');
    expect(linkText('Coming right towards you')).toBe('Add a guide');
  });

  test('should pass over a row with no info, or whose title links no achievement, and count the others', async () => {
    linkXboxGuides(
      ['Coming right towards you', 'Punch in the face', "Old brother's secrets"].map((title) => guide(title))
    );
    await open('game-achievements/won-with-dlc', {}, false, () => {
      find('.info', rowOf('Coming right towards you')).remove();
      find('.title', rowOf('Punch in the face')).removeAttribute('href');
    });

    await expectAppliesLive(extraGuides.showXboxAchievementGuides, pageHtml);

    expect(linkText("Old brother's secrets")).toBe('2 guides');
  });

  // Most games have no copied guides: their rows aren't read before the page shows
  test("should read no row while no site that's on has a guide with content", async () => {
    const rows = vi.spyOn(guideMatches, 'rowAchievement');
    linkXboxGuides([guide('Punch in the face', '')]);
    await open('game-achievements/won-with-dlc', { showXboxAchievementGuides: true });

    expect([rows.mock.calls.length, linkText('Coming right towards you')]).toEqual([0, 'Add a guide']);
  });

  test("should count a game the viewer hasn't played, drawing a count of its own where the site shows none, and take it away again", async () => {
    const url = 'https://www.xboxachievements.com/game/thor-the-video-game/guide/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder', [url]);
    handOverImportedGuides(url, [guide('Legend of Valhalla'), guide('Savior of Asgard')]);
    await open('game-achievements/thor-not-played', {});
    const info = (): string =>
      required(required(guideLink('Legend of Valhalla').closest('li')).parentElement).innerHTML;
    const before = info();

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': true });
    await vi.waitFor(() => expect(linkText('Savior of Asgard')).toBe('1 guide'));

    expect(linkText('Legend of Valhalla')).toBe('4 guides');
    // As the site draws its counts where the viewer hasn't played: a link in a plain span, first in the row's info
    expect(required(guideLink('Savior of Asgard').parentElement).outerHTML).toBe(
      '<span><a href="/a149855/savior-of-asgard-achievement#oSolutions" title="How to unlock the Savior of Asgard achievement">1 guide</a></span>'
    );
    const drawn = required(guideLink('Savior of Asgard').parentElement);
    expect(required(drawn.parentElement).firstElementChild).toBe(drawn);

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': false });
    await vi.waitFor(() => expect(info()).toBe(before));
  });

  // Thor again, with no count on the site for either row: one gets a count, the other a warning
  test("should draw a list's counts and warnings from the one root its group's features share, leaving theirs when taken away", async () => {
    const url = 'https://www.xboxachievements.com/game/thor-the-video-game/guide/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder', [url]);
    handOverImportedGuides(url, [
      guide('Savior of Asgard'),
      guide('Legend of Valhalla'),
      guide('Legend of Valhalla', '<p>Another way.</p>')
    ]);
    await open('game-achievements/thor-not-played', {}, false, () => {
      guideLink('Legend of Valhalla').parentElement?.remove();
    });
    const list = required(rowOf('Savior of Asgard').parentElement);
    const mounted = vi.spyOn(page, 'mount');
    const groupRoots = vi.spyOn(page, 'sharedRootOf');
    onTestFinished(await addAchievementLeaderboardLink());
    const withLinks = list.innerHTML;

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': true });
    await vi.waitFor(() => expect(linkText('Savior of Asgard')).toBe('1 guide'));

    expect(list.querySelectorAll(`.${styles.guideCountsChoose}`)).toHaveLength(1);
    expect(mounted.mock.calls.filter(([, parent]) => list.contains(parent))).toEqual([]);
    expect(new Set(groupRoots.mock.results.map(({ value }) => value)).size).toBe(1);

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': false });
    await vi.waitFor(() => expect(list.innerHTML).toBe(withLinks));
  });

  // A site turned off adds nothing, even while another site is on and both have the achievement's guide
  test("should leave a site that's off out of the counts while another is on, and add it once it's on", async () => {
    linkXboxGuides([guide("Old brother's secrets")]);
    setGuideLinks('gameAchievementsPsnProfilesGuideUrl', 'Opus-Castle', psnUrls);
    handOverImportedGuides(psnUrls[0], [guide("Old brother's secrets")]);
    handOverImportedGuides(psnUrls[1], [guide("Old brother's secrets")]);
    await open('game-achievements/won-with-dlc', { showXboxAchievementGuides: true, showPsnProfilesGuides: false });

    expect(linkText("Old brother's secrets")).toBe('2 guides');

    setSettings({ 'game.extraGuides.showPsnProfilesGuides': true });
    await vi.waitFor(() => expect(linkText("Old brother's secrets")).toBe('4 guides'));
  });

  test("should count a DLC page's achievements, whose links show their guides on their own page", async () => {
    const url = 'https://www.xboxachievements.com/game/gears-of-war-judgment/guide/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Gears-of-War-Judgment', [url]);
    handOverImportedGuides(url, [guide('Long Bomb')]);

    await open('game-dlc/won', { showXboxAchievementGuides: true });

    expect(linkText('Long Bomb')).toBe('5 guides');
    expect(guideLink('Long Bomb').getAttribute('href')).toBe('/a176124/long-bomb-achievement?showguides=1');
  });

  test("should count the achievement page's own guides in its panel", async () => {
    const url = 'https://www.xboxachievements.com/game/g-force/guide/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'GForce', [url]);
    handOverImportedGuides(
      url,
      getReseroGuides(readFixtureDocument('@ta-x-test-views/xbox-achievements-guide/g-force.html'), url)
    );

    await open('achievement-page/with-solutions', { showXboxAchievementGuides: true }, true);

    expect(linkText('Combat Veteran')).toBe('3 guides');
  });

  // Gears of War's Inconceivable!: five guides on the site, and two Gamertag Nation members'
  test("should count every member's guide to an achievement, as its page shows them, but not a post with nothing to show", async () => {
    const url = 'https://www.gamertagnation.com/game/gears-of-war/guides/';
    const [first, ...others] = getGamertagNationGuides(
      readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/gears-of-war-inconceivable.html'),
      url
    );
    setGuideLinks('gameAchievementsGamertagNationGuideUrl', 'Gears-of-War', [url]);
    handOverImportedGuides(url, [{ ...first, guide: '' }, first, ...others]);

    await open('achievement-page/inconceivable', { showGamertagNationGuides: true }, true);

    expect(linkText('Inconceivable!')).toBe('7 guides');
  });

  // Thor, unplayed, with no guides on the site: the panel's title isn't a link, so the drawn count links the page itself
  test("should draw a count of its own in the achievement page's panel where the site shows none, linked to the page", async () => {
    const url = 'https://www.xboxachievements.com/game/thor-the-video-game/guide/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder', [url]);
    handOverImportedGuides(url, [guide('Savior of Asgard')]);

    await open('achievement-page/savior-of-asgard', { showXboxAchievementGuides: true }, true, () => {
      window.location.href = 'https://www.trueachievements.com/a149855/savior-of-asgard-achievement';
    });

    // In the site's empty lock, as it draws the count of an unplayed game's achievement that has guides
    const drawn = required(guideLink('Savior of Asgard').parentElement);
    expect(drawn.outerHTML).toBe(
      '<span class="lock"><a href="/a149855/savior-of-asgard-achievement#oSolutions" title="How to unlock the Savior of Asgard achievement">1 guide</a></span>'
    );
    expect(required(drawn.parentElement).firstElementChild).toBe(drawn);
  });

  // G-Force Agent, won, with no guides on the site: the site's lock has only the unlock date
  test("should draw a count of its own after the unlock date in the achievement page's panel, and take it away again", async () => {
    const url = 'https://www.xboxachievements.com/game/g-force/guide/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'GForce', [url]);
    handOverImportedGuides(url, [guide('G-Force Agent')]);
    await open('achievement-page/g-force-agent', {}, true, () => {
      window.location.href = 'https://www.trueachievements.com/a34842/gforce-agent-achievement';
    });
    const lock = find('.ach-panel .info > span.lock');
    const before = lock.outerHTML;

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': true });
    await vi.waitFor(() => expect(lock.textContent.trim()).toBe('07 Jan 24 at 11:56 - 1 guide'));
    expect(guideLink('G-Force Agent').parentElement).toBe(lock);

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': false });
    await vi.waitFor(() => expect(lock.outerHTML).toBe(before));
  });

  // Maelstrom Arena Champion, played and not won, with no guides on the site: the site's lock has only "Locked", no dash
  test("should draw a count of its own after the site's Locked in the achievement page's panel, as the site writes its own", async () => {
    const url = 'https://www.xboxachievements.com/game/the-elder-scrolls-online-tamriel-unlimited/guide/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'The-Elder-Scrolls-Online-Tamriel-Unlimited', [url]);
    handOverImportedGuides(url, [guide('Maelstrom Arena Champion')]);
    await open('achievement-page/locked-no-site-guides', { showXboxAchievementGuides: true }, true, () => {
      window.location.href = 'https://www.trueachievements.com/a209931/maelstrom-arena-champion-achievement';
    });

    const lock = find('.ach-panel .info > span.lock');
    await vi.waitFor(() => expect(lock.textContent.trim()).toBe('Locked - 1 guide'));
    expect(guideLink('Maelstrom Arena Champion').parentElement).toBe(lock);
  });

  test("should count a guide page's guides once its import finishes, and take them off when it's removed, reading each change's titles once", async () => {
    const reads = vi.spyOn(guideSiteLinks, 'readPages');
    const { rows, submit } = guideSitePanel('xbox-achievements');
    openTab();
    await open('game-achievements/won-with-dlc', { showXboxAchievementGuides: true });

    submit(xboxUrl);
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
    // Our script on the guide page reads it
    handOverImportedGuides(xboxUrl, [guide('Coming right towards you')]);
    await vi.waitFor(() => expect(linkText('Coming right towards you')).toBe('1 guide'));

    click(find(guideLinkSelectors.removeLink, rows()[0]));
    await vi.waitFor(() => expect(linkText('Coming right towards you')).toBe('Add a guide'));

    // Linked, imported, removed: each read once (none on opening: the page was read before the section mounted)
    const readFor = reads.mock.calls.map(([links]) => links.map(({ url, guides }) => `${url} ${guides}`).join());
    expect(readFor).toEqual([`${xboxUrl} null`, `${xboxUrl} 1`, '']);
  });

  test("should take a removed page's guides off the counts while another of the site's pages is importing, reading each change's pages once", async () => {
    const reads = vi.spyOn(guideSiteLinks, 'readPages');
    setGuideLinks('gameAchievementsPsnProfilesGuideUrl', 'Opus-Castle', [psnUrls[0]]);
    handOverImportedGuides(psnUrls[0], [guide('Coming right towards you')]);
    const { rows, submit } = guideSitePanel('psnprofiles');
    openTab();
    await open('game-achievements/won-with-dlc', { showPsnProfilesGuides: true });
    expect(linkText('Coming right towards you')).toBe('1 guide');

    // The second page's import starts, and is never handed over
    click(find(guideLinkSelectors.addLink));
    submit(psnUrls[1]);
    await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());

    click(find(guideLinkSelectors.removeLink, rows()[0]));
    await vi.waitFor(() => expect(linkText('Coming right towards you')).toBe('Add a guide'));

    // The waiting page starting its import changes the links but not what's read: a read under way isn't started again
    const readFor = reads.mock.calls.map(([links]) => links.map(({ url, guides }) => `${url} ${guides}`).join());
    expect(readFor).toEqual([...new Set(readFor)]);
  });

  // A page that can't be read again adds none: the other page's read fails when one is removed
  test("should count none of a page whose guides can't be read again after a change", async () => {
    setGuideLinks('gameAchievementsPsnProfilesGuideUrl', 'Opus-Castle', psnUrls);
    handOverImportedGuides(psnUrls[0], [guide('Coming right towards you')]);
    handOverImportedGuides(psnUrls[1], [guide('Coming right towards you')]);
    const { rows } = guideSitePanel('psnprofiles');
    openTab();
    await open('game-achievements/won-with-dlc', { showPsnProfilesGuides: true });
    expect(linkText('Coming right towards you')).toBe('2 guides');
    // Failing inside the store rather than stubbing importedGuides.get: a Vitest mock's own promise counts as handled,
    // so a rejection left unhandled wouldn't show
    vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementation(() => {
      throw new DOMException('IndexedDB failed', 'UnknownError');
    });

    click(find(guideLinkSelectors.removeLink, rows()[0]));

    await vi.waitFor(() => expect(linkText('Coming right towards you')).toBe('Add a guide'));
  });

  describe('with guides sharing a title', () => {
    const title = "Old brother's secrets";
    // Old brother's secrets (a374806) has one guide on the site. Coming right towards you (a374829, "Add a guide")
    // becomes a second achievement with its title, as a game's achievement and its DLC's can be
    const row = (id: string): Element => required(find(`a.title[href^="/a${id}/"]`).closest('li'));
    const countText = (id: string): string => find('.info > span > a', row(id)).textContent.trim();
    const marks = (): string[] =>
      [...document.querySelectorAll(`.${styles.guideCountsChoose} a`)].map(
        (mark) =>
          `${required(find('a.title', required(mark.closest('li'))).getAttribute('href')).slice(1, 8)} ${mark.getAttribute('aria-label')}`
      );
    const shareTitle = (): void => {
      find('a.title', row('374829')).textContent = title;
      find(':scope > p', row('374829')).textContent = 'Found the secret in the DLC';
    };

    test('should give each achievement its guide where their descriptions tell them apart', async () => {
      linkXboxGuides([
        { ...guide(title), description: "Had entered into Alvaro's bedroom." },
        { ...guide(title), description: 'Found the secret in the DLC' }
      ]);
      await open('game-achievements/won-with-dlc', { showXboxAchievementGuides: true }, false, shareTitle);

      expect([countText('374806'), countText('374829'), marks()]).toEqual(['2 guides', '1 guide', []]);
    });

    // The list words a won achievement as done ("Found the secret in the DLC"), where the guide has it as it was before
    test('should give a won achievement the guide with the description it had before it was won', async () => {
      linkXboxGuides([{ ...guide(title), description: 'Find the secret in the DLC.' }]);
      stubSharedTitles([
        { id: '374806', title, description: "Had entered into Alvaro's bedroom" },
        { id: '374829', title, description: 'Found the secret in the DLC' }
      ]);
      await open('game-achievements/won-with-dlc', { showXboxAchievementGuides: true }, false, shareTitle);

      expect([countText('374806'), countText('374829'), marks()]).toEqual(['1 guide', '1 guide', []]);
    });

    // Area 86's two Inside the Converter have one description too, and are worth 150 and 115
    test('should give the one guide to the achievement worth what it says, where they share the description too', async () => {
      const description = "Had entered into Alvaro's bedroom";
      linkXboxGuides([{ ...guide(title), description, gamerscore: 40 }]);
      stubSharedTitles([
        { id: '374806', title, description, gamerscore: 20 },
        { id: '374829', title, description, gamerscore: 40 }
      ]);
      await open('game-achievements/won-with-dlc', { showXboxAchievementGuides: true }, false, () => {
        shareTitle();
        find(':scope > p', row('374829')).textContent = description;
      });

      expect([countText('374806'), countText('374829'), marks()]).toEqual(['1 guide', '1 guide', []]);
    });

    test("should add neither where nothing tells them apart, warning on both, until one's picked, and take the warnings away off", async () => {
      linkXboxGuides([guide(title), guide(title, '<p>Find it in the DLC.</p>')]);
      await open('game-achievements/won-with-dlc', {}, false, shareTitle);
      const before = pageHtml();

      setSettings({ 'game.extraGuides.showXboxAchievementGuides': true });
      const warning = `XboxAchievements has 2 guides titled ${title}: choose this achievement's on its page`;
      await vi.waitFor(() => expect(marks()).toEqual([`a374829 ${warning}`, `a374806 ${warning}`]));
      expect([countText('374806'), countText('374829')]).toEqual(['1 guide', 'Add a guide']);
      // Linked to the achievement's page, where its guide site tab asks which is its
      expect(find(`.${styles.guideCountsChoose} a`, row('374829')).getAttribute('href')).toBe(
        '/a374829/coming-right-towards-you-achievement'
      );

      // Picking the second for one leaves the first to the other
      await act(() => pickGuide(xboxUrl, title, '374829', 1));
      expect([countText('374806'), countText('374829'), marks()]).toEqual(['2 guides', '1 guide', []]);

      setSettings({ 'game.extraGuides.showXboxAchievementGuides': false });
      await act(() => pickGuide(xboxUrl, title, '374829', 0));
      await vi.waitFor(() => expect(pageHtml()).toBe(before));
    });
  });

  // Thor's Savior of Asgard, unplayed: with no guides on the site, its row has no count to put the warning after
  test("should warn first in a row the site shows no count in, and after a count of its own once a site's guide is the achievement's", async () => {
    const title = 'Savior of Asgard';
    const xbox = 'https://www.xboxachievements.com/game/thor-the-video-game/guide/';
    const psn = 'https://psnprofiles.com/guide/1003-thor-trophy-guide';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder', [xbox]);
    handOverImportedGuides(xbox, [guide(title), guide(title, '<p>Another way.</p>')]);
    setGuideLinks('gameAchievementsPsnProfilesGuideUrl', 'Thor-God-of-Thunder', [psn]);
    handOverImportedGuides(psn, [guide(title)]);
    await open('game-achievements/thor-not-played', {});
    const info = find('.info', rowOf(title));
    const before = info.innerHTML;
    const firstTwo = (): string[] =>
      [...info.children]
        .slice(0, 2)
        .map((part) => part.querySelector('a')?.getAttribute('aria-label') ?? part.outerHTML);
    const [ownFirst] = firstTwo();
    const warning = `XboxAchievements has 2 guides titled ${title}: choose this achievement's on its page`;

    setSettings({ 'game.extraGuides.showXboxAchievementGuides': true });
    await vi.waitFor(() => expect(firstTwo()).toEqual([warning, ownFirst]));

    setSettings({ 'game.extraGuides.showPsnProfilesGuides': true });
    await vi.waitFor(() => expect(linkText(title)).toBe('1 guide'));
    expect(firstTwo()).toEqual([required(guideLink(title).parentElement).outerHTML, warning]);

    setSettings({
      'game.extraGuides.showXboxAchievementGuides': false,
      'game.extraGuides.showPsnProfilesGuides': false
    });
    await vi.waitFor(() => expect(info.innerHTML).toBe(before));
  });

  describe("on an achievement page whose site's guides share its title", () => {
    const g = 'https://www.xboxachievements.com/game/g-force/guide/';
    const tab = (): Element => find(guideSiteTabPanel('xbox-achievements'));
    // The copied guides shown among the solutions, by their text
    const solutions = (): string[] =>
      ['First.', 'Second.'].filter((text) =>
        [...document.querySelectorAll('div.body')].some((body) => body.textContent.trim() === text)
      );

    beforeEach(async () => {
      setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'GForce', [g]);
      handOverImportedGuides(g, [guide('Combat Veteran', '<p>First.</p>'), guide('Combat Veteran', '<p>Second.</p>')]);
      await open('achievement-page/with-solutions', { showXboxAchievementGuides: true }, true);
    });

    test("should ask in its tab which is the achievement's, showing neither until one is picked", () => {
      expect(tab().textContent).toContain("XboxAchievements has 2 guides titled Combat Veteran, and I couldn't tell");
      expect(solutions()).toEqual([]);
      expect(linkText('Combat Veteran')).toBe('2 guides');
    });

    test("should warn by its count without linking to the page it's on, pointing to the tab", () => {
      const mark = find(`.ach-panel .${styles.guideCountsChoose}`);

      expect([mark.querySelector('a'), find('[role="img"]', mark).getAttribute('aria-label')]).toEqual([
        null,
        "XboxAchievements has 2 guides titled Combat Veteran: choose this achievement's in its guide site tab"
      ]);
    });

    test('should show the guide picked, keep the pick, and ask again when the user chooses again', async () => {
      click([...tab().querySelectorAll('a')].filter(({ textContent }) => textContent === 'This one')[1]);

      await vi.waitFor(() => expect(solutions()).toEqual(['Second.']));
      expect(linkText('Combat Veteran')).toBe('3 guides');
      expect(pickedGuides.value).toEqual({ [g]: { 'Combat Veteran': { 34853: 1 } } });
      expect(tab().textContent).toContain('You chose this achievement');

      click(required([...tab().querySelectorAll('a')].find(({ textContent }) => textContent === 'Choose again')));

      await vi.waitFor(() => expect(solutions()).toEqual([]));
      expect(pickedGuides.value).toEqual({});
    });
  });
});
