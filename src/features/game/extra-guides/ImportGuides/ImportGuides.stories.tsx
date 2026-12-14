import { callAll } from '@ta-x-lib';
import { mount, waitForSideColumnSlot } from '@ta-x-page';
import { GamesRegex } from '@ta-x-site';
import { answerFetches, fakeImportTabs, siteMarkup } from '@ta-x-storybook';
import aFriendshipResurrectedPage from '@ta-x-test-views/achievement-page/a-friendship-resurrected.html?raw';
import aztecVictoryPage from '@ta-x-test-views/achievement-page/aztec-victory.html?raw';
import didEverybodySeeThatPage from '@ta-x-test-views/achievement-page/did-everybody-see-that.html?raw';
import gForceAgentPage from '@ta-x-test-views/achievement-page/g-force-agent.html?raw';
import persianVictoryPage from '@ta-x-test-views/achievement-page/persian-victory.html?raw';
import relatedJpXboxOne from '@ta-x-test-views/achievement-page/related-solutions-jp-xbox-one.html?raw';
import relatedXboxOne from '@ta-x-test-views/achievement-page/related-solutions-xbox-one.html?raw';
import relatedXbox360 from '@ta-x-test-views/achievement-page/related-solutions.html?raw';
import saviorOfAsgardPage from '@ta-x-test-views/achievement-page/savior-of-asgard.html?raw';
import ageOfEmpiresAchievementsPage from '@ta-x-test-views/game-achievements/age-of-empires-2.html?raw';
import legoPiratesAchievementsPage from '@ta-x-test-views/game-achievements/lego-pirates.html?raw';
import thorAchievementsPage from '@ta-x-test-views/game-achievements/thor-not-played.html?raw';
import gamertagNationGtaV from '@ta-x-test-views/gamertag-nation-guides/grand-theft-auto-v.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-guides/lego-pirates.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force.html?raw';
import playstationTrophiesGtaV from '@ta-x-test-views/playstation-trophies-guide/grand-theft-auto-v.html?raw';
import playstationTrophiesLegoPirates from '@ta-x-test-views/playstation-trophies-guide/lego-pirates.html?raw';
import psnProfilesGtaV from '@ta-x-test-views/psnprofiles-guide/grand-theft-auto-v.html?raw';
import psnProfilesLegoPirates from '@ta-x-test-views/psnprofiles-guide/lego-pirates.html?raw';
import trueSteamAchievementsEnhanced from '@ta-x-test-views/truesteamachievements-achievement/a-friendship-resurrected-enhanced.html?raw';
import trueSteamAchievementsPc from '@ta-x-test-views/truesteamachievements-achievement/a-friendship-resurrected.html?raw';
import trueTrophiesPs4 from '@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html?raw';
import xboxAchievementsAgeOfEmpires from '@ta-x-test-views/xbox-achievements-guide/age-of-empires-2.html?raw';
import xboxAchievementsGForce from '@ta-x-test-views/xbox-achievements-guide/g-force.html?raw';
import xboxAchievementsGtaV from '@ta-x-test-views/xbox-achievements-guide/grand-theft-auto-v.html?raw';
import xboxAchievementsLegoPirates from '@ta-x-test-views/xbox-achievements-guide/lego-pirates.html?raw';
import xboxAchievementsThor from '@ta-x-test-views/xbox-achievements-guide/thor.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { forgetImportTurns, pageKey, setGuideLinks, type GuideSiteId } from '../../shared';
import { gameLink, loadGuideSite, rowAchievement, type LoadedGuideSite } from '../guide-site-links';
import { guideSites } from '../guide-sites';
import { handOverImportedGuides, importedGuides, importedGuidesKey } from '../imported-guides';
import {
  handOverRelatedGuides,
  readRelatedGuides,
  readRelatedRows,
  relatedSites,
  type RelatedSiteId
} from '../related-guides';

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
  xboxAchievementsLegoPirates: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/lego-pirates-of-the-caribbean/guide/',
    html: xboxAchievementsLegoPirates
  },
  playstationTrophiesLegoPirates: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/lego-pirates-of-the-caribbean/guide/',
    html: playstationTrophiesLegoPirates
  },
  gamertagNationLegoPirates: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/lego-pirates-of-the-caribbean/guides/',
    html: gamertagNationLegoPirates
  },
  psnProfilesLegoPirates: {
    site: 'psnprofiles',
    url: 'https://psnprofiles.com/guide/6221-lego-pirates-of-the-caribbean-trophy-guide',
    html: psnProfilesLegoPirates
  },
  xboxAchievementsThor: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/thor-the-video-game/guide/',
    html: xboxAchievementsThor
  },
  xboxAchievementsAgeOfEmpires: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/age-of-empires-2-definitive-edition/guide/',
    html: xboxAchievementsAgeOfEmpires
  },
  xboxAchievementsGtaV: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/grand-theft-auto-v/guide/',
    html: xboxAchievementsGtaV
  },
  gamertagNationGtaV: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/grand-theft-auto-v-xbox-one/guides',
    html: gamertagNationGtaV
  },
  playstationTrophiesGtaV: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/grand-theft-auto-5-ps4/guide/',
    html: playstationTrophiesGtaV
  },
  psnProfilesGtaV: {
    site: 'psnprofiles',
    url: 'https://psnprofiles.com/guide/400-grand-theft-auto-v-trophy-guide',
    html: psnProfilesGtaV
  }
} satisfies Record<string, { site: GuideSiteId; url: string; html: string }>;

// The captured pages of GTA V's A Friendship Resurrected versions with guides on the sister sites, by the address its
// Related Achievements and Trophies rows link: TrueAchievements' are fetched, the others' handed over from their tab
const relatedPages: Record<string, string> = {
  'https://www.trueachievements.com/a179383/a-friendship-resurrected-achievement': relatedXbox360,
  'https://www.trueachievements.com/a195089/a-friendship-resurrected-achievement': relatedXboxOne,
  'https://www.trueachievements.com/a196169/a-friendship-resurrected-achievement': relatedJpXboxOne,
  'https://www.truetrophies.com/t94736/a-friendship-resurrected-trophy': trueTrophiesPs4,
  'https://truesteamachievements.com/a79027/a-friendship-resurrected-achievement': trueSteamAchievementsPc,
  'https://truesteamachievements.com/a3085213/a-friendship-resurrected-achievement': trueSteamAchievementsEnhanced
};

const relatedPageFor = (url: string): string | undefined =>
  Object.entries(relatedPages).find(([address]) => pageKey(address) === pageKey(url))?.[1];

const parsed = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

type GuidePage = keyof typeof guidePages;

const gForceGuides: GuidePage[] = ['xboxAchievementsGForce', 'playstationTrophiesGForce'];
// A guide on every site
const legoPiratesGuides: GuidePage[] = [
  'xboxAchievementsLegoPirates',
  'playstationTrophiesLegoPirates',
  'gamertagNationLegoPirates',
  'psnProfilesLegoPirates'
];
const gtaVGuides: GuidePage[] = [
  'xboxAchievementsGtaV',
  'gamertagNationGtaV',
  'playstationTrophiesGtaV',
  'psnProfilesGtaV'
];

// The pages, each with its game's guide pages, captured with the CSS our components use (capture.md), so drawn with it
// (`sitePage`). A list keeps main only, so its side column is empty
const pages = {
  // Thor's Savior of Asgard: not played, no solutions on the site
  notPlayedNoGuide: { html: saviorOfAsgardPage, guides: ['xboxAchievementsThor'] },
  // Age of Empires II's Aztec Victory: not played, with solutions
  notPlayedWithGuides: { html: aztecVictoryPage, guides: ['xboxAchievementsAgeOfEmpires'] },
  // G-Force's G-Force Agent: won, no solutions
  playedNoGuide: { html: gForceAgentPage, guides: gForceGuides },
  // LEGO Pirates of the Caribbean's Did everybody see that?: won, with solutions, and a guide on every guide site
  playedWithGuides: { html: didEverybodySeeThatPage, guides: legoPiratesGuides },
  // Age of Empires II's Persian Victory, Return of Rome's: the game's own shares its title
  titleShared: { html: persianVictoryPage, guides: ['xboxAchievementsAgeOfEmpires'] },
  // GTA V's A Friendship Resurrected: with solutions, a guide on every guide site, and versions with guides
  // on all three sister sites (its Related Achievements and Trophies rows)
  relatedGuides: { html: aFriendshipResurrectedPage, guides: gtaVGuides },
  // LEGO Pirates of the Caribbean's achievements, all won, with guides on every guide site
  playedList: { html: legoPiratesAchievementsPage, guides: legoPiratesGuides },
  // Thor's achievements, not played (each count in a plain span with no lock): Savior of Asgard has no count from the
  // site, so only an imported guide gives it one
  notPlayedList: { html: thorAchievementsPage, guides: ['xboxAchievementsThor'] },
  // Age of Empires II's achievements, not played: the game's Persian Victory shares its title with Return of Rome's
  titleSharedList: { html: ageOfEmpiresAchievementsPage, guides: ['xboxAchievementsAgeOfEmpires'] }
} satisfies Record<string, { html: string; guides: GuidePage[] }>;

type Page = keyof typeof pages;

const achievementPages: Page[] = [
  'notPlayedNoGuide',
  'notPlayedWithGuides',
  'playedNoGuide',
  'playedWithGuides',
  'titleShared',
  'relatedGuides'
];
const listPages: Page[] = ['playedList', 'notPlayedList', 'titleSharedList'];

// What's done once the section is there, as a reader would. Each runs again when a control changes, which remounts
// the story, so these are an arg rather than a play function
const actions = {
  nothing: 'nothing',
  importClicked: 'Import clicked',
  importWaiting: 'Import clicked, the guide tab not answering',
  otherTab: 'another tab selected',
  siteTurnedOff: "the first guide's site turned off"
} as const;

type Action = keyof typeof actions;

interface StoryArgs {
  page: Page;
  // The sites turned on in the settings menu
  on: GuideSiteId[];
  // The sister sites turned on (Show Related … Guides), whose tabs list the achievement's versions with guides there
  relatedOn: RelatedSiteId[];
  // The game's guide pages: not linked (each site asks for one), linked, linked and imported, or mixed (linked, every
  // other one imported: on LEGO Pirates, XboxAchievements' and Gamertag Nation's). Import clicked (`action`) links
  // them without importing. The sister sites' versions are imported with `imported`, every other one with `mixed`
  guides: 'notLinked' | 'linked' | 'imported' | 'mixed';
  // Whether the guide pages keep their achievements' descriptions: without, nothing tells guides sharing a title apart
  // (Persian Victory), so the page asks which is its and the list's count leaves them out
  descriptions: boolean;
  action: Action;
}

const importing = (action: Action) => action === 'importClicked' || action === 'importWaiting';

// An element the section draws, once it's there; none if it doesn't come in time, or once the story's gone
const drawn = async <T extends Element>(find: () => T | undefined, stopped: () => boolean): Promise<T | undefined> => {
  for (let tries = 0; tries < 100 && !stopped(); tries++) {
    const found = find();
    if (found) {
      return found;
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  return undefined;
};

const section = () => document.querySelector('.ta-x-import-guides');
const tabs = () => [...(section()?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])];

const doAction = async (action: Action, page: Page, stopped: () => boolean) => {
  if (importing(action)) {
    // A link drawn as a button
    const button = await drawn(
      () =>
        [...(section()?.querySelectorAll<HTMLElement>('[role="button"]') ?? [])].find(
          (b) => b.textContent.trim() === 'Import'
        ),
      stopped
    );
    button?.click();
  } else if (action === 'otherTab') {
    (await drawn(() => tabs()[1], stopped))?.click();
  } else if (action === 'siteTurnedOff' && (await drawn(() => tabs()[0], stopped))) {
    site(guidePages[pages[page].guides[0]].site).enabled.value = false;
  }
};

// The section mounted as import-guides mounts it: every site loaded, then above the side column's first full section.
// The achievement's title is read from the page itself, as the story's address isn't the achievement's
const ExtraGuidesPage = ({ page, action }: Pick<StoryArgs, 'page' | 'action'>) => {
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
        <ImportGuides
          sites={guideSites}
          initialLoaded={initialLoaded}
          achievement={achievement}
          loadRelatedRows={() => Promise.resolve(relatedRowsOf(page))}
        />,
        slot.parent,
        slot.before
      ).unmount;
      await doAction(action, page, () => stopped);
    })();

    return () => {
      stopped = true;
      unmount?.();
    };
  }, [page, action]);

  return <div class="main middle" dangerouslySetInnerHTML={{ __html: pageMarkup(page) }} />;
};

// A page as shown: an achievements list keeps main only, so gets an empty side column
const pageMarkup = (page: Page): string => {
  if (achievementPages.includes(page)) {
    return siteMarkup(pages[page].html);
  }

  return `${siteMarkup(pages[page].html)}<aside></aside>`;
};

// The game's name as the feature reads it, from the page's game link
const gameOf = (html: string): string =>
  GamesRegex.Extract.gameName(
    new DOMParser().parseFromString(html, 'text/html').querySelector<HTMLAnchorElement>(gameLink)?.href ?? ''
  );

// The page's Related Achievements and Trophies rows with guides, as import-guides reads them from its late side column
// (a story page keeps that section in place); none on a page without it
const relatedRowsOf = (page: Page) => readRelatedRows(parsed(pages[page].html), 'https://www.trueachievements.com/');

// A guide page's guides as imported, without their descriptions if the story says so
const importedOn = (key: GuidePage, descriptions: boolean) => {
  const { site: id, url, html } = guidePages[key];
  const guides = site(id).getGuides(new DOMParser().parseFromString(html, 'text/html'), url);

  return descriptions ? guides : guides.map((guide) => ({ ...guide, description: undefined }));
};

const relatedLinks = 'gameAchievementsRelatedGuideUrl';

// The sites' settings, the game's links and the imported guides for a story, and all put back after it, with the
// guide tab an import opens
const setUp = async ({ page, on, relatedOn, guides, descriptions, action }: StoryArgs): Promise<() => void> => {
  // As a new page would: an import left waiting on a tab that never answers (`importWaiting`) would hold up this one's
  forgetImportTurns();
  const game = gameOf(pages[page].html);
  const linked = guides === 'notLinked' && !importing(action) ? [] : pages[page].guides;
  const imported = importing(action)
    ? []
    : guides === 'imported'
      ? linked
      : guides === 'mixed'
        ? linked.filter((_, index) => index % 2 === 0)
        : [];
  const settingsWere = guideSites.map(({ enabled }) => enabled.value);
  const relatedSettingsWere = relatedSites.map(({ enabled }) => enabled.value);
  guideSites.forEach(({ id, enabled }) => (enabled.value = on.includes(id)));
  relatedSites.forEach(({ id, enabled }) => (enabled.value = relatedOn.includes(id)));
  const relatedImported = Object.keys(relatedPages).filter((_, index) =>
    importing(action) ? false : guides === 'imported' || (guides === 'mixed' && index % 2 === 0)
  );
  await Promise.all(
    Object.entries(relatedPages).map(([url, html]) =>
      relatedImported.includes(url)
        ? importedGuides.set(pageKey(url), readRelatedGuides(parsed(html), url))
        : importedGuides.delete(pageKey(url))
    )
  );
  // An imported version is linked to the game, as importing it links it
  setGuideLinks(relatedLinks, game, relatedImported.map(pageKey));
  // TrueAchievements' versions are fetched
  const putFetchesBack = answerFetches(
    Object.fromEntries(
      Object.entries(relatedPages).filter(([url]) => new URL(url).hostname.endsWith('trueachievements.com'))
    )
  );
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
        ? importedGuides.set(importedGuidesKey(guidePages[key].url), importedOn(key, descriptions))
        : importedGuides.delete(importedGuidesKey(guidePages[key].url))
    )
  );
  // A captured guide page (or a sister site's version) hands its guides over, unless the story's tab never answers; any
  // other page never answers
  const putTabsBack = fakeImportTabs((url) => {
    if (action === 'importWaiting') {
      return undefined;
    }

    const key = (Object.keys(guidePages) as GuidePage[]).find(
      (candidate) => importedGuidesKey(guidePages[candidate].url) === importedGuidesKey(url)
    );
    const related = relatedPageFor(url);

    return key
      ? () => handOverImportedGuides(url, importedOn(key, descriptions))
      : related
        ? () => handOverRelatedGuides(parsed(related), url)
        : undefined;
  });

  return () =>
    callAll([
      putTabsBack,
      putFetchesBack,
      () => guideSites.forEach(({ enabled }, index) => (enabled.value = settingsWere[index])),
      () => relatedSites.forEach(({ enabled }, index) => (enabled.value = relatedSettingsWere[index])),
      () => guideSites.forEach((guideSite) => setGuideLinks(guideSite.setting, game, [])),
      () => Object.values(guidePages).forEach(({ url }) => void importedGuides.delete(importedGuidesKey(url))),
      () => setGuideLinks(relatedLinks, game, []),
      () => Object.keys(relatedPages).forEach((url) => void importedGuides.delete(pageKey(url)))
    ]);
};

const allSites = guideSites.map(({ id }) => id);
const allRelatedSites = relatedSites.map(({ id }) => id);

const meta = {
  title: 'Game/Extra Guides/ImportGuides',
  render: ({ page, action }: StoryArgs) => <ExtraGuidesPage page={page} action={action} />,
  beforeEach: ({ args }) => setUp(args),
  parameters: { sitePage: ({ page }: StoryArgs) => pages[page].html },
  args: {
    page: 'playedWithGuides',
    on: allSites,
    relatedOn: allRelatedSites,
    guides: 'imported',
    descriptions: true,
    action: 'nothing'
  },
  argTypes: {
    on: { control: 'check', options: allSites },
    relatedOn: { control: 'check', options: allRelatedSites },
    guides: { control: 'inline-radio', options: ['notLinked', 'linked', 'imported', 'mixed'] },
    action: { control: 'select', options: Object.keys(actions), labels: actions }
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// An achievement's page, its game's guides imported and shown at the top of its solutions, or as the site's heading
// and list where it has none. The page picks the gamer's state and the site's: not played or won, with or without
// solutions, Persian Victory, whose game has another by its title (the guides' descriptions tell them apart; turn
// `descriptions` off and the page asks which is its), and GTA V's A Friendship Resurrected, whose versions on the
// sister sites have guides: each sister site's tab lists them, and their imported guides are shown at the top of the
// solutions, the highest scored first, each saying which version it came from. `guides`, `on`, `relatedOn` and
// `action` pick the reader's
export const OnAnAchievement: Story = {
  argTypes: { page: { control: 'select', options: achievementPages } }
};

// A game's achievements list: each row's guide link counts the imported guides too (a row without a count gets a drawn
// one), and turning a site off puts its counts back. On Age of Empires II's (`titleSharedList`), with `descriptions`
// off, the two Persian Victory rows' counts leave out the guides nothing tells apart, with a warning linking to the
// achievement's page
export const OnTheAchievementsList: Story = {
  args: { page: 'playedList' },
  argTypes: {
    page: { control: 'select', options: listPages },
    relatedOn: { table: { disable: true } },
    action: { table: { disable: true } }
  }
};
