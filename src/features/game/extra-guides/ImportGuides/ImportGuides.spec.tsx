import {
  click,
  find,
  mountForTest,
  mountInPage,
  openTab,
  readFixtureDocument,
  renderElement,
  required,
  setHtml,
  setSettings,
  tick
} from '@ta-x-test';
import { TabsStyles } from '@ta-x-ui';
import { act } from 'preact/test-utils';

import { getGuideLinks, guideSitesStyles, setGuideLinks, TabbedSectionStyles as SectionStyles } from '../../shared';
import { guideLinkSelectors } from '../../shared/guide-sites/guide-links.spec-helpers';
import { getGamertagNationGuides, getReseroGuides } from '../guide-pages';
import * as guideSiteLinks from '../guide-site-links';
import { guideSitePanel, stubSharedTitles } from '../guide-site-panel.spec-helpers';
import { guideSites } from '../guide-sites';
import * as importedGuidesModule from '../imported-guides';
import { getImportedGuides, handOverImportedGuides } from '../imported-guides';
import { pickedGuides, pickGuide } from '../picked-guides';
import ImportGuidesStyles from '../styles';

import type { GuideSiteId } from '../../shared';
import type { CountedSite } from '../guide-counts';
import type { GuideAchievement, SharedTitles } from '../guide-matching';
import type { LinkedPage, LoadedGuideSite } from '../guide-site-links';

import { ImportGuides } from './ImportGuides';

// The sites each render hands the guide counts, which redraw every row's count when they change
const counted = vi.hoisted(() => [] as CountedSite[][]);
vi.mock('../guide-counts', () => ({
  GuideCounts: ({ sites }: { sites: CountedSite[] }) => {
    counted.push(sites);
    return null;
  }
}));

describe('game/extra-guides/ImportGuides', () => {
  beforeEach(() => {
    stubSharedTitles();
  });

  // Every site, each loaded with no links, as the page loads them
  const nothingLinked: LoadedGuideSite = { links: [], pages: [] };
  const props = () => ({
    sites: guideSites,
    initialLoaded: Object.fromEntries(guideSites.map(({ id }) => [id, nothingLinked])) as Record<
      GuideSiteId,
      LoadedGuideSite
    >,
    achievement: null,
    initialSharedTitles: [] as SharedTitles
  });

  beforeEach(() => {
    setSettings({
      'game.extraGuides.showXboxAchievementGuides': true,
      'game.extraGuides.showPlaystationTrophyGuides': true,
      'game.extraGuides.showGamertagNationGuides': true,
      'game.extraGuides.showPsnProfilesGuides': true
    });
  });

  // A tab panel's id: its group's page-unique id (useTabs), then the tab's
  const panelId = (id: string) => expect.stringMatching(new RegExp(`^ta-x-tabs-group-\\d+-${id}$`));

  test('renders a tabbed section, with a tab for each guide site across its top', () => {
    const section = renderElement(<ImportGuides {...props()} />);

    // The section and its tab bar are TabbedSection's (its spec checks them): the guides add their own classes
    expect(section.className).toBe(`${SectionStyles.tabbedSection} ${ImportGuidesStyles.importGuides}`);

    const list = find(':scope > ul', section);
    expect(
      [...list.children].map((link) => [
        link.textContent,
        link.getAttribute('aria-controls'),
        link.getAttribute('aria-selected')
      ])
    ).toEqual([
      ['Xbox Achievements', panelId('xbox-achievements'), 'true'],
      ['Gamertag Nation', panelId('gamertag-nation'), 'false'],
      ['Playstation Trophies', panelId('playstation-trophies'), 'false'],
      ['PSNProfiles', panelId('psnprofiles'), 'false']
    ]);
  });

  test('gives each site a tab holding its linked pages (asking for one when it has none)', () => {
    const section = renderElement(<ImportGuides {...props()} />);
    const contents = [...section.querySelectorAll(`:scope > article > .${TabsStyles.tabsContent}`)];

    expect(contents.map((content) => [content.id, content.hasAttribute('data-tab-visible')])).toEqual([
      [panelId('xbox-achievements'), true],
      [panelId('gamertag-nation'), false],
      [panelId('playstation-trophies'), false],
      [panelId('psnprofiles'), false]
    ]);
    expect(
      contents.map((content) => content.querySelector(`:scope > .${guideSitesStyles.guideLinks} label`)?.textContent)
    ).toEqual(['XboxAchievements Url', 'GamertagNation Url', 'PlaystationTrophies Url', 'PSNProfiles Url']);
  });

  test('renders a tab only for the sites turned on, showing the first', () => {
    setSettings({ 'game.extraGuides.showXboxAchievementGuides': false });
    const section = renderElement(<ImportGuides {...props()} />);

    expect(
      [...section.querySelectorAll(`.${TabsStyles.tabsLink}`)].map((link) => [
        link.textContent,
        link.getAttribute('aria-selected')
      ])
    ).toEqual([
      ['Gamertag Nation', 'true'],
      ['Playstation Trophies', 'false'],
      ['PSNProfiles', 'false']
    ]);
    expect(find('[data-tab-visible]', section).id).toEqual(panelId('gamertag-nation'));
  });

  test("switches to a guide site's panel when its tab is clicked", async () => {
    const container = document.createElement('div');
    await act(() => {
      mountForTest(<ImportGuides {...props()} />, container);
    });
    const links = [...container.querySelectorAll<HTMLElement>(`.${TabsStyles.tabsLink}`)];

    await act(() => links[2].click());

    expect(links.map((link) => link.getAttribute('aria-selected'))).toEqual(['false', 'false', 'true', 'false']);
    expect(find('[data-tab-visible]', container).id).toEqual(panelId('playstation-trophies'));
  });

  test("hands the guide counts new sites only when a site's pages change, not on every change to its links", async () => {
    setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
    // G-Force's guide page on PlaystationTrophies, linked and read
    const gforce = 'https://www.playstationtrophies.org/game/g-force/guide/';
    setGuideLinks('gameAchievementsPlaystationTrophiesGuideUrl', 'GForce', [gforce]);
    const initialLoaded = {
      ...props().initialLoaded,
      'playstation-trophies': {
        links: [{ url: gforce, guides: null, importing: false }],
        pages: [{ url: gforce, guides: null }]
      }
    };
    const container = document.body.appendChild(document.createElement('div'));
    await act(() => {
      mountForTest(<ImportGuides {...props()} initialLoaded={initialLoaded} />, container);
    });
    const { rows } = guideSitePanel('playstation-trophies');
    const before = counted.at(-1);
    const start = counted.length;

    // Removing the page changes the site's links at once, and its pages once they're read again
    click(find(guideLinkSelectors.removeLink, rows()[0]));

    await vi.waitFor(() =>
      expect(required(required(counted.at(-1)).find(({ name }) => name === 'Playstation Trophies')).pages).toEqual([])
    );
    // The sites from before the removal, then one new set: none for the links changing on their own
    expect(new Set(counted.slice(start).filter((sites) => sites !== before)).size).toBe(1);
  });

  test('should ask which achievements share a title only once a site with a guide is turned on', () => {
    const loadSharedTitles = stubSharedTitles();
    setSettings({ 'game.extraGuides.showGamertagNationGuides': false });
    const url = 'https://www.gamertagnation.com/game/age-of-empires-ii-definitive-edition/guides';
    const guides = getGamertagNationGuides(
      readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/age-of-empires-2.html'),
      url
    );
    const initialLoaded = {
      ...props().initialLoaded,
      'gamertag-nation': { links: [{ url, guides: guides.length, importing: false }], pages: [{ url, guides }] }
    };

    // mountInPage has run its effects by the time it returns, so there's nothing to wait for
    mountInPage(<ImportGuides {...props()} initialLoaded={initialLoaded} initialSharedTitles="reading" />);
    expect(loadSharedTitles).not.toHaveBeenCalled();

    setSettings({ 'game.extraGuides.showGamertagNationGuides': true });
    expect(loadSharedTitles).toHaveBeenCalledOnce();
  });

  // PlaystationTrophies' tab on Combat Veteran's page (G-Force), with G-Force's guide page linked and its guides read
  describe("a site's linked pages", () => {
    const setting = 'gameAchievementsPlaystationTrophiesGuideUrl';
    const gforce = 'https://www.playstationtrophies.org/game/g-force/guide/';
    const { rows, button, submit } = guideSitePanel('playstation-trophies');

    const openSection = async (
      page = '@ta-x-test-views/achievement-page/with-solutions.html',
      achievement: GuideAchievement | null = null
    ): Promise<void> => {
      setHtml(page);
      setSettings({ 'game.extraGuides.showPlaystationTrophyGuides': true });
      const guides = getReseroGuides(
        readFixtureDocument('@ta-x-test-views/playstation-trophies-guide/g-force.html'),
        gforce
      );
      handOverImportedGuides(gforce, guides);
      // Stored before the section reads or forgets them
      await vi.waitFor(async () => expect(await getImportedGuides(gforce)).not.toBeNull());
      const initialLoaded = {
        ...props().initialLoaded,
        'playstation-trophies': {
          links: [{ url: gforce, guides: guides.length, importing: false }],
          pages: [{ url: gforce, guides }]
        }
      };

      await act(() => {
        mountForTest(
          <ImportGuides {...props()} initialLoaded={initialLoaded} achievement={achievement} />,
          document.body.appendChild(document.createElement('div'))
        );
      });
    };

    beforeEach(() => {
      setSettings({
        'game.extraGuides.showXboxAchievementGuides': false,
        'game.extraGuides.showGamertagNationGuides': false,
        'game.extraGuides.showPsnProfilesGuides': false
      });
    });

    test('should add nothing for a guide page that is already linked, reading nothing again', async () => {
      setGuideLinks(setting, 'GForce', [gforce]);
      await openSection();

      click(find(guideLinkSelectors.addLink));
      await vi.waitFor(() => expect(button().value).toBe('Add'));
      submit(gforce);

      expect(rows()).toHaveLength(1);
      expect(getGuideLinks(setting, 'GForce')).toEqual([gforce]);
      expect(GM_openInTab).not.toHaveBeenCalled();
    });

    // The page keeps the links it opened with: another tab's change isn't shown here, nor undone
    describe("another tab having changed the game's links since", () => {
      const mgs = 'https://www.playstationtrophies.org/game/metal-gear-solid/guide/';
      const mgs3 = 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/';

      test('should keep the guide page linked there when linking one here', async () => {
        openTab();
        setGuideLinks(setting, 'GForce', [gforce]);
        await openSection();
        setGuideLinks(setting, 'GForce', [gforce, mgs]);

        click(find(guideLinkSelectors.addLink));
        await vi.waitFor(() => expect(button().value).toBe('Add'));
        submit(mgs3);

        expect(getGuideLinks(setting, 'GForce')).toEqual([gforce, mgs, mgs3]);
      });

      test('should keep the guide page linked there when removing one here', async () => {
        setGuideLinks(setting, 'GForce', [gforce]);
        await openSection();
        setGuideLinks(setting, 'GForce', [gforce, mgs]);

        click(find(guideLinkSelectors.removeLink, rows()[0]));

        expect(getGuideLinks(setting, 'GForce')).toEqual([mgs]);
      });
    });

    test("should add the site's solutions heading for the achievement on a page without solutions, taking it away with the last guide", async () => {
      setGuideLinks(setting, 'GForce', [gforce]);
      await openSection('@ta-x-test-views/achievement-page/savior-of-asgard.html', {
        id: '34853',
        title: 'Combat Veteran',
        description: ''
      });

      await vi.waitFor(() =>
        expect(find('#oSolutions').textContent.trim()).toBe('How to unlock the Combat Veteran achievement')
      );
      expect(document.querySelectorAll('ul.posts > li')).toHaveLength(1);

      click(find(guideLinkSelectors.removeLink, rows()[0]));

      await vi.waitFor(() => expect(document.querySelector('#oSolutions')).toBeNull());
      expect(document.querySelector('ul.posts')).toBeNull();
    });

    // Metal Gear Solid 3, the collection's other game on PlaystationTrophies, linked by its overview or review page
    test.each([
      'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/',
      'https://playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/review'
    ])("should take %s, another of a game's pages, as its guide page", async (value) => {
      openTab();
      setGuideLinks(setting, 'GForce', [gforce]);
      await openSection();

      click(find(guideLinkSelectors.addLink));
      await vi.waitFor(() => expect(button().value).toBe('Add'));
      submit(value);

      expect(getGuideLinks(setting, 'GForce')).toEqual([
        gforce,
        'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/'
      ]);
      await vi.waitFor(() => expect(rows()).toHaveLength(2));
    });

    test("should keep a removed guide page's guides while another game still links it", async () => {
      // A collection's games can share a guide page
      setGuideLinks(setting, 'GForce', [gforce]);
      setGuideLinks(setting, 'Metal-Gear-Solid-HD-Collection', [gforce]);
      const forget = vi.spyOn(importedGuidesModule, 'forgetImportedGuides');
      pickGuide(gforce, 'Combat Veteran', '34853', 1);
      await openSection();

      click(find(guideLinkSelectors.removeLink, rows()[0]));

      await vi.waitFor(() => expect(rows()).toHaveLength(0));
      expect(getGuideLinks(setting, 'GForce')).toEqual([]);
      expect(forget).not.toHaveBeenCalled();
      expect(pickedGuides.value).toEqual({ [gforce]: { 'Combat Veteran': { 34853: 1 } } });
      expect(await getImportedGuides(gforce)).not.toBeNull();
    });

    // Each change to the links reads the pages again: one read can finish after a later one
    test("should keep the pages read for the site's latest links, dropping an earlier read that finishes after", async () => {
      openTab();
      setGuideLinks(setting, 'GForce', [gforce]);
      await openSection();
      const reads: ((pages: LinkedPage[]) => void)[] = [];
      vi.spyOn(guideSiteLinks, 'readPages').mockImplementation(() => new Promise((resolve) => reads.push(resolve)));
      const mgs3 = 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/';
      const latest = [{ url: mgs3, guides: null }];

      click(find(guideLinkSelectors.removeLink, rows()[0]));
      await vi.waitFor(() => expect(reads).toHaveLength(1));
      // With none left, the tab asks for one
      await vi.waitFor(() => expect(button().value).toBe('Save'));
      submit(mgs3);
      await vi.waitFor(() => expect(reads).toHaveLength(2));
      // Each read's pages kept (or not) and drawn before the next finishes
      await act(async () => {
        reads[1](latest);
        await tick();
      });
      await act(async () => {
        reads[0]([]);
        await tick();
      });

      expect(counted.at(-1)).toEqual([{ name: 'Playstation Trophies', pages: latest }]);
    });

    test("should forget a removed guide page's guides and picks once no game links it", async () => {
      setGuideLinks(setting, 'GForce', [gforce]);
      pickGuide(gforce, 'Combat Veteran', '34853', 1);
      await openSection();

      click(find(guideLinkSelectors.removeLink, rows()[0]));

      await vi.waitFor(async () => expect(await getImportedGuides(gforce)).toBeNull());
      expect(pickedGuides.value).toEqual({});
    });
  });
});
