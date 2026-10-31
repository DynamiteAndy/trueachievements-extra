import { click, find, mountForTest, openTab, readFixtureDocument, setHtml } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { getGuideLinks, setGuideLinks } from '../../shared';
import { guideLinkSelectors } from '../../shared/guide-sites/guide-links.spec-helpers';
import { getReseroGuides } from '../guide-pages';
import { guideSitePanel } from '../guide-site-panel.spec-helpers';
import { guideSites } from '../guide-sites';
import * as importedGuidesModule from '../imported-guides';
import { getImportedGuides, handOverImportedGuides } from '../imported-guides';
import { pickedGuides, pickGuide } from '../picked-guides';

import { GuideSitePanel } from './GuideSitePanel';

describe('game/extra-guides/GuideSitePanel', () => {
  const setting = 'gameAchievementsPlaystationTrophiesGuideUrl';
  const site = guideSites.find(({ id }) => id === 'playstation-trophies');
  // G-Force on PlaystationTrophies
  const gforce = 'https://www.playstationtrophies.org/game/g-force/guide/';
  const gforceGuides = () =>
    getReseroGuides(readFixtureDocument('@ta-x-test-views/playstation-trophies-guide/g-force.html'), gforce);

  const { rows, button, submit } = guideSitePanel('playstation-trophies');

  // PlaystationTrophies' tab on Combat Veteran's page on TrueAchievements, for G-Force, with G-Force's guide page linked
  // and its guides read
  const openPanel = async (): Promise<void> => {
    setHtml('@ta-x-test-views/achievement-page/with-solutions.html');
    if (!site) {
      throw new Error('no PlaystationTrophies site');
    }
    handOverImportedGuides(gforce, gforceGuides());
    const guides = (await getImportedGuides(gforce))?.length ?? null;
    // In its tab panel, which the spec helper finds it by, and a box in that, as the loader's is on the page
    const tabPanel = document.body.appendChild(document.createElement('div'));
    tabPanel.id = 'ta-x-tabs-playstation-trophies';
    const container = tabPanel.appendChild(document.createElement('div'));
    onTestFinished(() => tabPanel.remove());

    const initialLinks = [{ url: gforce, guides, importing: false }];

    await act(() => {
      mountForTest(<GuideSitePanel site={site} initialLinks={initialLinks} onLinks={vi.fn()} />, container);
    });
  };

  test('should add nothing for a guide page that is already linked, reading nothing again', async () => {
    setGuideLinks(setting, 'GForce', [gforce]);
    await openPanel();

    click(find(guideLinkSelectors.addLink));
    await vi.waitFor(() => expect(button().value).toBe('Add'));
    submit(gforce);

    expect(rows()).toHaveLength(1);
    expect(getGuideLinks(setting, 'GForce')).toEqual([gforce]);
    expect(GM_openInTab).not.toHaveBeenCalled();
  });

  // Metal Gear Solid 3, the collection's other game on PlaystationTrophies, linked by its overview or review page
  test.each([
    'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/',
    'https://playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/review'
  ])("should take %s, another of a game's pages, as its guide page", async (value) => {
    openTab();
    setGuideLinks(setting, 'GForce', [gforce]);
    await openPanel();

    click(find(guideLinkSelectors.addLink));
    await vi.waitFor(() => expect(button().value).toBe('Add'));
    submit(value);

    expect(getGuideLinks(setting, 'GForce')).toEqual([
      gforce,
      'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/'
    ]);
    expect(rows()).toHaveLength(2);
  });

  test("should keep a removed guide page's guides while another game still links it", async () => {
    // A collection's games can share a guide page
    setGuideLinks(setting, 'GForce', [gforce]);
    setGuideLinks(setting, 'Metal-Gear-Solid-HD-Collection', [gforce]);
    const forget = vi.spyOn(importedGuidesModule, 'forgetImportedGuides');
    pickGuide(gforce, 'Combat Veteran', '34853', 1);
    await openPanel();

    click(find(guideLinkSelectors.removeLink, rows()[0]));

    await vi.waitFor(() => expect(rows()).toHaveLength(0));
    expect(getGuideLinks(setting, 'GForce')).toEqual([]);
    expect(forget).not.toHaveBeenCalled();
    expect(pickedGuides.value).toEqual({ [gforce]: { 'Combat Veteran': { 34853: 1 } } });
    expect(await getImportedGuides(gforce)).not.toBeNull();
  });

  test("should forget a removed guide page's guides and picks once no game links it", async () => {
    setGuideLinks(setting, 'GForce', [gforce]);
    pickGuide(gforce, 'Combat Veteran', '34853', 1);
    await openPanel();

    click(find(guideLinkSelectors.removeLink, rows()[0]));

    await vi.waitFor(async () => expect(await getImportedGuides(gforce)).toBeNull());
    expect(pickedGuides.value).toEqual({});
  });
});
