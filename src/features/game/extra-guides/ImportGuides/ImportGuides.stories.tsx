import { callAll } from '@ta-x-lib';
import { mount, waitForSideColumnSlot } from '@ta-x-page';
import { GamesRegex } from '@ta-x-site';
import { fakeImportTabs, siteMarkup } from '@ta-x-storybook';
import legoPiratesPage from '@ta-x-test-views/achievement-page/lego-pirates.html?raw';
import gForceAgentPage from '@ta-x-test-views/achievement-page/old-video-player.html?raw';
import combatVeteranPage from '@ta-x-test-views/achievement-page/with-solutions.html?raw';
import gForceAchievementsPage from '@ta-x-test-views/game-achievements/g-force-site-guides.html?raw';
import opusCastlePage from '@ta-x-test-views/game-achievements/won-with-dlc-won-status.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-guides/lego-pirates.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force.html?raw';
import xboxAchievementsGForce from '@ta-x-test-views/xbox-achievements-guide/g-force.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { setGuideLinks, type GuideSiteId } from '../../shared';
import { gameLink, loadGuideSite, rowAchievement, type LoadedGuideSite } from '../guide-site-links';
import { guideSites } from '../guide-sites';
import { handOverImportedGuides, importedGuides, importedGuidesKey } from '../imported-guides';

import { ImportGuides } from './ImportGuides';

const site = (id: GuideSiteId) => guideSites.find((guideSite) => guideSite.id === id) ?? guideSites[0];

// The captured guide pages, each read by its site's own reader as an import reads it
const guidePages = {
  xboxAchievementsGForce: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/g-force/guide/',
    html: xboxAchievementsGForce
  },
  playstationTrophiesGForce: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/g-force/guide/',
    html: playstationTrophiesGForce
  },
  gamertagNationLegoPirates: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/lego-pirates-of-the-caribbean/guides/',
    html: gamertagNationLegoPirates
  }
} satisfies Record<string, { site: GuideSiteId; url: string; html: string }>;

type GuidePage = keyof typeof guidePages;

const guidesOn = (page: GuidePage) => {
  const { site: id, url, html } = guidePages[page];

  return site(id).getGuides(new DOMParser().parseFromString(html, 'text/html'), url);
};

// The achievement pages, and games' achievements pages (their captures keep main only, so the side column is empty)
const pages = {
  combatVeteran: siteMarkup(combatVeteranPage),
  gForceAgent: siteMarkup(gForceAgentPage),
  legoPirates: siteMarkup(legoPiratesPage),
  opusCastleAchievements: `${siteMarkup(opusCastlePage, 'body')}<aside></aside>`,
  gForceAchievements: `${siteMarkup(gForceAchievementsPage, 'main')}<aside></aside>`
};

interface StoryArgs {
  page: keyof typeof pages;
  // The sites turned on in the settings menu
  on: GuideSiteId[];
  // The guide pages the game links, and the ones of those whose guides were imported
  linked: GuidePage[];
  imported: GuidePage[];
  // Whether the guide tab an import opens hands its guides over, or never answers (the site wants a bot check)
  guideTabAnswers: boolean;
  // XboxAchievements' second guide given its first's title, neither with a description, as a game's achievement and its
  // DLC's share one (Age of Empires II's Persian Victory): nothing tells them apart, so that row asks which is its
  titlesShared: boolean;
}

// The section mounted as import-guides mounts it: every site loaded, then above the side column's first full section.
// The achievement's title is read from the page itself, as the story's address isn't the achievement's
const ExtraGuidesPage = ({ page, titlesShared }: Pick<StoryArgs, 'page' | 'titlesShared'>) => {
  useLayoutEffect(() => {
    let stopped = false;
    let unmount: (() => void) | undefined;

    void (async () => {
      if (!document.querySelector(gameLink)) {
        return;
      }

      const panel = document.querySelector('.ach-panel');
      const achievement = (panel && rowAchievement(panel)) ?? null;
      const initialLoaded = Object.fromEntries(
        await Promise.all(guideSites.map(async (guideSite) => [guideSite.id, await loadGuideSite(guideSite)]))
      ) as Record<GuideSiteId, LoadedGuideSite>;
      const slot = await waitForSideColumnSlot();
      if (!slot || stopped) {
        return;
      }

      unmount = mount(
        <ImportGuides sites={guideSites} initialLoaded={initialLoaded} achievement={achievement} />,
        slot.parent,
        slot.before
      ).unmount;
    })();

    return () => {
      stopped = true;
      unmount?.();
    };
  }, []);

  return <div class="main middle" dangerouslySetInnerHTML={{ __html: pageMarkup(page, titlesShared) }} />;
};

// The game's name as the feature reads it, from the page's game link
const gameOf = (html: string): string =>
  GamesRegex.Extract.gameName(
    new DOMParser().parseFromString(html, 'text/html').querySelector<HTMLAnchorElement>(gameLink)?.href ?? ''
  );

// A page as shown: with titlesShared, the achievements list's last row takes the title XboxAchievements' first two
// guides share (a mission not on the captured list), so that row has two guides nothing tells apart
const pageMarkup = (page: StoryArgs['page'], titlesShared: boolean): string => {
  if (!titlesShared || page !== 'gForceAchievements') {
    return pages[page];
  }

  const html = new DOMParser().parseFromString(pages[page], 'text/html');
  const titles = html.querySelectorAll('li a.title');
  const last = titles[titles.length - 1];
  if (last) {
    last.textContent = guidesOn('xboxAchievementsGForce')[0].title;
  }

  return html.body.innerHTML;
};

// A page's guides as imported: with titlesShared, XboxAchievements' first two share the first's title, undescribed
const importedOn = (page: GuidePage, titlesShared: boolean) => {
  const guides = guidesOn(page);
  if (!titlesShared || guidePages[page].site !== 'xbox-achievements') {
    return guides;
  }

  return guides.map((guide, index) =>
    index > 1 ? guide : { ...guide, title: guides[0].title, description: undefined }
  );
};

// The sites' settings, the game's links and the imported guides for a story, and all put back after it, with the
// guide tab an import opens
const setUp = async ({ page, on, linked, imported, guideTabAnswers, titlesShared }: StoryArgs): Promise<() => void> => {
  const game = gameOf(pages[page]);
  const settingsWere = guideSites.map(({ enabled }) => enabled.value);
  guideSites.forEach(({ id, enabled }) => (enabled.value = on.includes(id)));
  guideSites.forEach((guideSite) =>
    setGuideLinks(
      guideSite.setting,
      game,
      linked.filter((key) => guidePages[key].site === guideSite.id).map((key) => importedGuidesKey(guidePages[key].url))
    )
  );
  // The others cleared too: IndexedDB outlives a reload, which runs no story's put back
  await Promise.all(
    (Object.keys(guidePages) as GuidePage[]).map((key) =>
      imported.includes(key)
        ? importedGuides.set(importedGuidesKey(guidePages[key].url), importedOn(key, titlesShared))
        : importedGuides.delete(importedGuidesKey(guidePages[key].url))
    )
  );
  // A captured guide page hands its guides over, unless the story's tab never answers; any other page never answers
  const putTabsBack = fakeImportTabs((url) => {
    const key = (Object.keys(guidePages) as GuidePage[]).find(
      (candidate) => importedGuidesKey(guidePages[candidate].url) === importedGuidesKey(url)
    );

    return key && guideTabAnswers ? () => handOverImportedGuides(url, importedOn(key, titlesShared)) : undefined;
  });

  return () =>
    callAll([
      putTabsBack,
      () => guideSites.forEach(({ enabled }, index) => (enabled.value = settingsWere[index])),
      () => guideSites.forEach((guideSite) => setGuideLinks(guideSite.setting, game, [])),
      () => Object.values(guidePages).forEach(({ url }) => void importedGuides.delete(importedGuidesKey(url)))
    ]);
};

const allSites = guideSites.map(({ id }) => id);

const meta = {
  title: 'Game/Extra Guides/ImportGuides',
  render: ({ page, titlesShared }: StoryArgs) => <ExtraGuidesPage page={page} titlesShared={titlesShared} />,
  beforeEach: ({ args }) => setUp(args),
  args: {
    page: 'combatVeteran',
    on: allSites,
    linked: ['xboxAchievementsGForce', 'playstationTrophiesGForce'],
    imported: ['xboxAchievementsGForce', 'playstationTrophiesGForce'],
    guideTabAnswers: true,
    titlesShared: false
  },
  argTypes: {
    page: { control: 'select', options: Object.keys(pages) },
    on: { control: 'check', options: allSites },
    linked: { control: 'check', options: Object.keys(guidePages) },
    imported: { control: 'check', options: Object.keys(guidePages) }
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// Combat Veteran in G-Force: two sites' guides imported, shown at the top of its solutions; the third site asks for a
// guide page. The page, the sites turned on, the game's linked pages and those imported come from the controls:
// - G-Force Agent (gForceAgent) has no solutions, so the guides get the site's heading and list;
// - Did everybody see that? (legoPirates) has Gamertag Nation's guide (link and import gamertagNationLegoPirates);
// - Opus Castle's achievements page (opusCastleAchievements), with nothing linked: each site asks for its guide page;
// - linked but not imported: the page offers Import, and no guide shows;
// - every site off: no section, and no guides
export const GuidesOnAnAchievement: Story = {};

const clickImport: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.click(await canvas.findByRole('button', { name: 'Import' }));
};

// Import clicked, the guide tab not answering yet: the row says it's importing, and where to look
export const Importing: Story = { args: { imported: [], guideTabAnswers: false }, play: clickImport };

// Import clicked: the guide tab hands the guides over, and the guide joins the solutions
export const Imported: Story = { args: { imported: [] }, play: clickImport };

// Another site's tab selected
export const OtherTabSelected: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: site('playstation-trophies').label }));
  }
};

// A site turned off in the settings menu while the page is open: its tab and guide go at once
export const SiteTurnedOffLive: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole('tab', { name: site('playstation-trophies').label });
    site('playstation-trophies').enabled.value = false;
  }
};

// G-Force's achievements page, the gamer having won all, with both G-Force guide pages imported: each row's guide link
// counts the copied guides too (Master Agent and Combat Veteran up by two; G-Force Agent's "Add a guide" now "2 guides",
// and the two quoted missions' "1 guide", from XboxAchievements alone). Turning a site off in the controls puts its
// counts back
export const CountsOnTheAchievementsList: Story = { args: { page: 'gForceAchievements' } };

// The achievements list where two of XboxAchievements' guides share a row's title and nothing tells them apart: that
// row's count leaves them out, with a warning after it linking to the achievement's page, whose tab asks which is its
export const CountsWithGuidesToChoose: Story = { args: { page: 'gForceAchievements', titlesShared: true } };
