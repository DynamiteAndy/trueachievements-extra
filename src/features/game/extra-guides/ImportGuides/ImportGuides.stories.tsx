import { callAll } from '@ta-x-lib';
import { mount, waitForSideColumnSlot } from '@ta-x-page';
import { GamesRegex } from '@ta-x-site';
import { settings } from '@ta-x-storage';
import {
  answerFetches,
  choice,
  drawn,
  eachRun,
  fakeImportTabs,
  importsPage,
  linkedPages,
  linkedPagesName,
  openField,
  sectionActions,
  selectedTab,
  selectTab,
  settingArgs,
  settingToggle,
  siteMarkup,
  standInSitePictures,
  underSiteName,
  whatsDone,
  withSiteCssOf
} from '@ta-x-storybook';
import aFriendshipResurrectedPage from '@ta-x-test-views/achievement-page/a-friendship-resurrected.html?raw';
import aztecVictoryPage from '@ta-x-test-views/achievement-page/aztec-victory.html?raw';
import wrongFightPage from '@ta-x-test-views/achievement-page/bring-it-to-the-wrong-fight.html?raw';
import capitalOffensePage from '@ta-x-test-views/achievement-page/capital-offense.html?raw';
import damageDealerPage from '@ta-x-test-views/achievement-page/damage-dealer.html?raw';
import dayOnePage from '@ta-x-test-views/achievement-page/day-one.html?raw';
import didEverybodySeeThatPage from '@ta-x-test-views/achievement-page/did-everybody-see-that.html?raw';
import dynamitePage from '@ta-x-test-views/achievement-page/dynamite.html?raw';
import gForceAgentPage from '@ta-x-test-views/achievement-page/g-force-agent.html?raw';
import gardenValuePage from '@ta-x-test-views/achievement-page/garden-value.html?raw';
import inconceivablePage from '@ta-x-test-views/achievement-page/inconceivable.html?raw';
import persianVictoryPage from '@ta-x-test-views/achievement-page/persian-victory.html?raw';
import relatedJpXboxOne from '@ta-x-test-views/achievement-page/related-solutions-jp-xbox-one.html?raw';
import relatedXboxOne from '@ta-x-test-views/achievement-page/related-solutions-xbox-one.html?raw';
import relatedXbox360 from '@ta-x-test-views/achievement-page/related-solutions.html?raw';
import saviorOfAsgardPage from '@ta-x-test-views/achievement-page/savior-of-asgard.html?raw';
import thankYouPage from '@ta-x-test-views/achievement-page/thank-you.html?raw';
import ageOfEmpiresSideColumn from '@ta-x-test-views/game-achievements/age-of-empires-2-side-column.html?raw';
import ageOfEmpiresAchievementsPage from '@ta-x-test-views/game-achievements/age-of-empires-2.html?raw';
import legoPiratesSideColumn from '@ta-x-test-views/game-achievements/lego-pirates-side-column.html?raw';
import legoPiratesAchievementsPage from '@ta-x-test-views/game-achievements/lego-pirates.html?raw';
import thorAchievementsPage from '@ta-x-test-views/game-achievements/thor-not-played.html?raw';
import thorSideColumn from '@ta-x-test-views/game-achievements/thor-side-column.html?raw';
import gamertagNationAgeOfEmpires from '@ta-x-test-views/gamertag-nation-guides/age-of-empires-2.html?raw';
import gamertagNationGForce from '@ta-x-test-views/gamertag-nation-guides/g-force.html?raw';
import gamertagNationGears from '@ta-x-test-views/gamertag-nation-guides/gears-of-war-inconceivable.html?raw';
import gamertagNationGtaV from '@ta-x-test-views/gamertag-nation-guides/grand-theft-auto-v.html?raw';
import gamertagNationGtaVi from '@ta-x-test-views/gamertag-nation-guides/grand-theft-auto-vi.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-guides/lego-pirates.html?raw';
import gamertagNationNoGuides from '@ta-x-test-views/gamertag-nation-guides/no-guides.html?raw';
import gamertagNationTunic from '@ta-x-test-views/gamertag-nation-guides/tunic.html?raw';
import gamertagNationXboxOne from '@ta-x-test-views/gamertag-nation-guides/xbox-one.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force.html?raw';
import playstationTrophiesGtaV from '@ta-x-test-views/playstation-trophies-guide/grand-theft-auto-v.html?raw';
import playstationTrophiesGtaVi from '@ta-x-test-views/playstation-trophies-guide/grand-theft-auto-vi.html?raw';
import playstationTrophiesLegoPirates from '@ta-x-test-views/playstation-trophies-guide/lego-pirates.html?raw';
import playstationTrophiesNoGuide from '@ta-x-test-views/playstation-trophies-guide/no-guide.html?raw';
import playstationTrophiesThor from '@ta-x-test-views/playstation-trophies-guide/thor.html?raw';
import playstationTrophiesTunic from '@ta-x-test-views/playstation-trophies-guide/tunic.html?raw';
import psnProfilesAgeOfEmpires from '@ta-x-test-views/psnprofiles-guide/age-of-empires-2.html?raw';
import psnProfilesGtaV from '@ta-x-test-views/psnprofiles-guide/grand-theft-auto-v.html?raw';
import psnProfilesGtaVi from '@ta-x-test-views/psnprofiles-guide/grand-theft-auto-vi.html?raw';
import psnProfilesLegoPirates from '@ta-x-test-views/psnprofiles-guide/lego-pirates.html?raw';
import psnProfilesRayman from '@ta-x-test-views/psnprofiles-guide/rayman-legends-retold.html?raw';
import psnProfilesTunicHighlights from '@ta-x-test-views/psnprofiles-guide/tunic-highlights.html?raw';
import psnProfilesTunic from '@ta-x-test-views/psnprofiles-guide/tunic.html?raw';
import trueSteamAchievementsEnhanced from '@ta-x-test-views/truesteamachievements-achievement/a-friendship-resurrected-enhanced.html?raw';
import trueSteamAchievementsPc from '@ta-x-test-views/truesteamachievements-achievement/a-friendship-resurrected.html?raw';
import trueTrophiesPs4 from '@ta-x-test-views/truetrophies-achievement/a-friendship-resurrected.html?raw';
import xboxAchievementsAdventureTime from '@ta-x-test-views/xbox-achievements-guide/adventure-time.html?raw';
import xboxAchievementsAgeOfEmpires from '@ta-x-test-views/xbox-achievements-guide/age-of-empires-2.html?raw';
import xboxAchievementsAsdivineDios from '@ta-x-test-views/xbox-achievements-guide/asdivine-dios.html?raw';
import xboxAchievementsGForce from '@ta-x-test-views/xbox-achievements-guide/g-force.html?raw';
import xboxAchievementsGears from '@ta-x-test-views/xbox-achievements-guide/gears-of-war-inconceivable.html?raw';
import xboxAchievementsGtaV from '@ta-x-test-views/xbox-achievements-guide/grand-theft-auto-v.html?raw';
import xboxAchievementsGtaVi from '@ta-x-test-views/xbox-achievements-guide/grand-theft-auto-vi.html?raw';
import xboxAchievementsLegoPirates from '@ta-x-test-views/xbox-achievements-guide/lego-pirates.html?raw';
import xboxAchievementsThor from '@ta-x-test-views/xbox-achievements-guide/thor.html?raw';
import xboxAchievementsTunic from '@ta-x-test-views/xbox-achievements-guide/tunic.html?raw';
import xboxAchievementsVivaPinata from '@ta-x-test-views/xbox-achievements-guide/viva-pinata.html?raw';
import xboxAchievementsXboxOne from '@ta-x-test-views/xbox-achievements-guide/xbox-one.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { pageKey, setGuideLinks, type GuideSiteId } from '../../shared';
import { rowAchievement } from '../guide-matches';
import { gameLink, loadGuideSite, type LoadedGuideSite } from '../guide-site-links';
import { guideSites } from '../guide-sites';
import { handOverImportedGuides, importedGuides, importedGuidesKey } from '../imported-guides';
import { forgetPickedGuides } from '../picked-guides';
import {
  handOverRelatedGuides,
  readRelatedGuides,
  readRelatedRows,
  relatedSites,
  type RelatedSiteId
} from '../related-guides';
import { readSharedTitles } from '../shared-titles';

import { ImportGuides } from './ImportGuides';

const site = (id: GuideSiteId) => guideSites.find((guideSite) => guideSite.id === id) ?? guideSites[0];

// The captured guide pages, each read by its site's own reader as an import reads it, but for its authors
// (`underSiteName`). Gamertag Nation has no guides for Thor and PlaystationTrophies none for Age of Empires II: each
// site's page for a game with none, at the game's address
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
  gamertagNationGForce: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/g-force/guides',
    html: gamertagNationGForce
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
  psnProfilesTunic: {
    site: 'psnprofiles',
    url: 'https://psnprofiles.com/guide/24224-tunic-trophy-guide',
    html: psnProfilesTunic
  },
  psnProfilesTunicHighlights: {
    site: 'psnprofiles',
    url: 'https://psnprofiles.com/guide/24344-tunic-trophy-guide',
    html: psnProfilesTunicHighlights
  },
  xboxAchievementsThor: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/thor-the-video-game/guide/',
    html: xboxAchievementsThor
  },
  playstationTrophiesThor: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/thor-the-video-game/guide/',
    html: playstationTrophiesThor
  },
  gamertagNationThor: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/thor-god-of-thunder/guides',
    html: gamertagNationNoGuides
  },
  xboxAchievementsAgeOfEmpires: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/age-of-empires-2-definitive-edition/guide/',
    html: xboxAchievementsAgeOfEmpires
  },
  gamertagNationAgeOfEmpires: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/age-of-empires-ii-definitive-edition/guides',
    html: gamertagNationAgeOfEmpires
  },
  playstationTrophiesAgeOfEmpires: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/age-of-empires-2-definitive-edition/guide/',
    html: playstationTrophiesNoGuide
  },
  psnProfilesAgeOfEmpires: {
    site: 'psnprofiles',
    url: 'https://psnprofiles.com/guide/23032-age-of-empires-ii-trophy-guide',
    html: psnProfilesAgeOfEmpires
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
  },
  xboxAchievementsGtaVi: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/grand-theft-auto-6/guide/',
    html: xboxAchievementsGtaVi
  },
  playstationTrophiesGtaVi: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/grand-theft-auto-6/guide/',
    html: playstationTrophiesGtaVi
  },
  gamertagNationGtaVi: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/grand-theft-auto-vi/guides',
    html: gamertagNationGtaVi
  },
  psnProfilesGtaVi: {
    site: 'psnprofiles',
    url: 'https://psnprofiles.com/guide/26440-grand-theft-auto-vi-trophy-guide',
    html: psnProfilesGtaVi
  },
  xboxAchievementsGears: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/gears-of-war/guide/',
    html: xboxAchievementsGears
  },
  gamertagNationGears: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/gears-of-war/guides',
    html: gamertagNationGears
  },
  xboxAchievementsXboxOne: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/xbox-one/guide/',
    html: xboxAchievementsXboxOne
  },
  gamertagNationXboxOne: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/xbox-one/guides',
    html: gamertagNationXboxOne
  },
  xboxAchievementsAdventureTime: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/adventure-time-explore-the-dungeon-because-i-dont-know/guide/',
    html: xboxAchievementsAdventureTime
  },
  psnProfilesRayman: {
    site: 'psnprofiles',
    url: 'https://psnprofiles.com/guide/26497-rayman-legends-retold-trophy-guide',
    html: psnProfilesRayman
  },
  xboxAchievementsAsdivineDios: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/asdivine-dios/guide/',
    html: xboxAchievementsAsdivineDios
  },
  xboxAchievementsVivaPinata: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/viva-pinata/guide/',
    html: xboxAchievementsVivaPinata
  },
  xboxAchievementsTunic: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/tunic/guide/',
    html: xboxAchievementsTunic
  },
  playstationTrophiesTunic: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/tunic/guide/',
    html: playstationTrophiesTunic
  },
  gamertagNationTunic: {
    site: 'gamertag-nation',
    url: 'https://www.gamertagnation.com/game/tunic/guides',
    html: gamertagNationTunic
  }
} satisfies Record<string, { site: GuideSiteId; url: string; html: string }>;

// The captured pages of GTA V's A Friendship Resurrected versions with guides on the sister sites, by the address its
// Related Achievements and Trophies rows link: TrueAchievements' are fetched, the others' handed over from their tab
const capturedRelatedPages: Record<string, string> = {
  'https://www.trueachievements.com/a179383/a-friendship-resurrected-achievement': relatedXbox360,
  'https://www.trueachievements.com/a195089/a-friendship-resurrected-achievement': relatedXboxOne,
  'https://www.trueachievements.com/a196169/a-friendship-resurrected-achievement': relatedJpXboxOne,
  'https://www.truetrophies.com/t94736/a-friendship-resurrected-trophy': trueTrophiesPs4,
  'https://truesteamachievements.com/a79027/a-friendship-resurrected-achievement': trueSteamAchievementsPc,
  'https://truesteamachievements.com/a3085213/a-friendship-resurrected-achievement': trueSteamAchievementsEnhanced
};

const parsed = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

// The feature reads these for itself, so the gamers' names are taken out of the pages: their guides show under the site's
// name too (`underSiteName`)
const withoutGamers = (html: string): string => {
  const page = parsed(html);
  page.querySelectorAll('li.solution > .gamer > a').forEach((gamer) => gamer.remove());
  return page.documentElement.outerHTML;
};

const relatedPages: Record<string, string> = Object.fromEntries(
  Object.entries(capturedRelatedPages).map(([url, html]) => [url, withoutGamers(html)])
);

const relatedPageFor = (url: string): string | undefined =>
  Object.entries(relatedPages).find(([address]) => pageKey(address) === pageKey(url))?.[1];

type GuidePage = keyof typeof guidePages;

const gForceGuides: GuidePage[] = ['xboxAchievementsGForce', 'playstationTrophiesGForce', 'gamertagNationGForce'];
const thorGuides: GuidePage[] = ['xboxAchievementsThor', 'playstationTrophiesThor'];
const ageOfEmpiresGuides: GuidePage[] = [
  'xboxAchievementsAgeOfEmpires',
  'gamertagNationAgeOfEmpires',
  'psnProfilesAgeOfEmpires'
];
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
// (`sitePage`). A list keeps main only, so its side column is a capture of its own (`sideColumn`), drawn beside it. A
// site's page saying it has no guide for the game (`noGuide`) is linked only while it's imported, to show the answer;
// PSNProfiles has no page at all for G-Force or Thor
const pages = {
  // Thor's Savior of Asgard: not played, no solutions on the site
  notPlayedNoGuide: { html: saviorOfAsgardPage, guides: thorGuides, noGuide: 'gamertagNationThor' },
  // Age of Empires II's Aztec Victory: not played, with solutions
  notPlayedWithGuides: {
    html: aztecVictoryPage,
    guides: ageOfEmpiresGuides,
    noGuide: 'playstationTrophiesAgeOfEmpires'
  },
  // G-Force's G-Force Agent: won, no solutions
  playedNoGuide: { html: gForceAgentPage, guides: gForceGuides },
  // LEGO Pirates of the Caribbean's Did everybody see that?: won, with solutions, and a guide on every guide site.
  // Gamertag Nation's was captured before votes were read, so it shows as one an older version imported
  playedWithGuides: { html: didEverybodySeeThatPage, guides: legoPiratesGuides },
  // Age of Empires II's Persian Victory: its Return of Rome DLC's shares its title, and XboxAchievements lists both
  titleShared: { html: persianVictoryPage, guides: ageOfEmpiresGuides, noGuide: 'playstationTrophiesAgeOfEmpires' },
  // GTA V's A Friendship Resurrected: with solutions, a guide on every guide site, and versions with guides
  // on all three sister sites (its Related Achievements and Trophies rows)
  relatedGuides: { html: aFriendshipResurrectedPage, guides: gtaVGuides },
  // TUNIC's Bring it to the wrong fight: two guides on PSNProfiles, so two pages linked on one site, paged in
  // the solutions with the other sites': one with a video, another with its author's coloured highlights, kept readable
  // in either theme. Gamertag Nation's only guide is for another achievement
  severalPages: {
    html: wrongFightPage,
    guides: [
      'psnProfilesTunic',
      'psnProfilesTunicHighlights',
      'xboxAchievementsTunic',
      'playstationTrophiesTunic',
      'gamertagNationTunic'
    ]
  },
  // Grand Theft Auto VI's Capital Offense: not played, with a solution, and a guide on every guide site, two members' on
  // Gamertag Nation
  gtaVi: {
    html: capitalOffensePage,
    guides: ['xboxAchievementsGtaVi', 'playstationTrophiesGtaVi', 'gamertagNationGtaVi', 'psnProfilesGtaVi']
  },
  // Gears of War's Inconceivable!: won, with a solution; the PlayStation sites have no page for the game
  gearsOfWar: { html: inconceivablePage, guides: ['xboxAchievementsGears', 'gamertagNationGears'] },
  // Xbox One's Day One, its game's only achievement: won, with a solution
  xboxOne: { html: dayOnePage, guides: ['xboxAchievementsXboxOne', 'gamertagNationXboxOne'] },
  // Adventure Time's Thank You: not played, with a solution, and a guide on one site only
  adventureTime: { html: thankYouPage, guides: ['xboxAchievementsAdventureTime'] },
  // Rayman Legends Retold's Dynamite: not played, no solutions, and a guide on PSNProfiles only
  rayman: { html: dynamitePage, guides: ['psnProfilesRayman'] },
  // Asdivine Dios's Damage Dealer and Viva Piñata's Garden Value: won, no solutions, and a guide on XboxAchievements only
  asdivineDios: { html: damageDealerPage, guides: ['xboxAchievementsAsdivineDios'] },
  vivaPinata: { html: gardenValuePage, guides: ['xboxAchievementsVivaPinata'] },
  // LEGO Pirates of the Caribbean's achievements, all won, with guides on every guide site
  playedList: { html: legoPiratesAchievementsPage, sideColumn: legoPiratesSideColumn, guides: legoPiratesGuides },
  // Thor's achievements, not played (each count in a plain span with no lock): Savior of Asgard has no count from the
  // site, so only an imported guide gives it one
  notPlayedList: {
    html: thorAchievementsPage,
    sideColumn: thorSideColumn,
    guides: thorGuides,
    noGuide: 'gamertagNationThor'
  },
  // Age of Empires II's achievements, not played: the game's Persian Victory shares its title with Return of Rome's
  titleSharedList: {
    html: ageOfEmpiresAchievementsPage,
    sideColumn: ageOfEmpiresSideColumn,
    guides: ageOfEmpiresGuides,
    noGuide: 'playstationTrophiesAgeOfEmpires'
  },
  titleToChooseList: {
    html: ageOfEmpiresAchievementsPage,
    sideColumn: ageOfEmpiresSideColumn,
    guides: ageOfEmpiresGuides,
    noGuide: 'playstationTrophiesAgeOfEmpires'
  },
  titleToChoose: { html: persianVictoryPage, guides: ageOfEmpiresGuides, noGuide: 'playstationTrophiesAgeOfEmpires' }
} satisfies Record<string, { html: string; sideColumn?: string; guides: GuidePage[]; noGuide?: GuidePage }>;

type Page = keyof typeof pages;

const achievementPages = [
  'notPlayedNoGuide',
  'notPlayedWithGuides',
  'playedNoGuide',
  'playedWithGuides',
  'titleShared',
  'titleToChoose',
  'relatedGuides',
  'severalPages',
  'gtaVi',
  'gearsOfWar',
  'xboxOne',
  'adventureTime',
  'rayman',
  'asdivineDios',
  'vivaPinata'
] as const satisfies Page[];
const listPages = ['playedList', 'notPlayedList', 'titleSharedList', 'titleToChooseList'] as const satisfies Page[];

interface StoryArgs {
  // An achievement's page, or a game's achievements list, and which
  show: 'achievement' | 'list';
  achievement?: (typeof achievementPages)[number];
  list?: (typeof listPages)[number];
  showXboxAchievementGuides: boolean;
  showPlaystationTrophyGuides: boolean;
  showGamertagNationGuides: boolean;
  showPsnProfilesGuides: boolean;
  // The sister sites, whose tabs list the achievement's versions with guides there. Offered, as their rows are, only on
  // an achievement's page: a list has no tabs for them (Storybook leaves out an arg whose control is hidden)
  showRelatedTrueAchievementsGuides?: boolean;
  showRelatedTrueTrophiesGuides?: boolean;
  showRelatedTrueSteamAchievementsGuides?: boolean;
  // The game's guide pages: `some` imports every other one (on LEGO Pirates, XboxAchievements' and Gamertag Nation's).
  // The sister sites' versions are imported with `imported`, every other one with `some`
  linked: keyof typeof linkedPages;
  // The site whose tab is selected (the first one shown, when it's off), which `action` is done in
  tab: GuideSiteId | RelatedSiteId;
  // The achievement's Related Achievements and Trophies rows, for the sister sites' tabs
  relatedRows?: 'read' | 'reading' | 'unread';
  action: Action;
}

const { extraGuides } = settings.game;
const fromArgs = settingArgs({
  showXboxAchievementGuides: extraGuides.showXboxAchievementGuides,
  showPlaystationTrophyGuides: extraGuides.showPlaystationTrophyGuides,
  showGamertagNationGuides: extraGuides.showGamertagNationGuides,
  showPsnProfilesGuides: extraGuides.showPsnProfilesGuides,
  showRelatedTrueAchievementsGuides: extraGuides.showRelatedTrueAchievementsGuides,
  showRelatedTrueTrophiesGuides: extraGuides.showRelatedTrueTrophiesGuides,
  showRelatedTrueSteamAchievementsGuides: extraGuides.showRelatedTrueSteamAchievementsGuides
});

const section = () => document.querySelector('.ta-x-import-guides');

const tabLabels = Object.fromEntries([...guideSites, ...relatedSites].map(({ id, label }) => [id, label]));

// What the reader does in the selected tab, and on a page asking which of two guides is its, choosing one
const actions = {
  ...sectionActions,
  importing: `${sectionActions.importing}; a sister site's other versions wait their turn`,
  guideChosen:
    'The first guide it offers chosen (where two share the title, and it asks, or offers its only one to link), with a way to choose again'
} as const;

type Action = keyof typeof actions;

// The links drawn as buttons that read `text` in the panel
const buttonsReading = (panel: HTMLElement | undefined, text: string): HTMLElement[] =>
  [...(panel?.querySelectorAll<HTMLElement>('[role="button"]') ?? [])].filter(
    (each) => each.textContent.trim() === text
  );

const doAction = async ({ tab, action }: Pick<StoryArgs, 'tab' | 'action'>, stopped: () => boolean) => {
  const panel = await selectTab(section, tabLabels[tab], stopped);

  if (action === 'fieldOpened') {
    await openField(panel, stopped);
  } else if (importsPage(action)) {
    // Every page the tab lists: they're read one at a time
    const first = await drawn(() => buttonsReading(panel, 'Import')[0], stopped);
    if (first) {
      buttonsReading(panel, 'Import').forEach((button) => button.click());
    }
  } else if (action === 'guideChosen') {
    (
      await drawn(() => [...buttonsReading(panel, 'This one'), ...buttonsReading(panel, 'Link this guide')][0], stopped)
    )?.click();
  }
};

const pageOf = ({ show, achievement = 'playedWithGuides', list = 'playedList' }: StoryArgs): Page =>
  show === 'list' ? list : achievement;

interface PageProps {
  page: Page;
  relatedRows: NonNullable<StoryArgs['relatedRows']>;
  tab: StoryArgs['tab'];
  action: Action;
}

// The section mounted as import-guides mounts it: every site loaded, then above the side column's first full section.
// The achievement's title is read from the page itself, as the story's address isn't the achievement's
const ExtraGuidesPage = ({ page, relatedRows, tab, action }: PageProps) => {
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
          initialSharedTitles={sharedTitlesOf(page)}
          loadRelatedRows={() => loadRelatedRows(page, relatedRows)}
        />,
        slot.parent,
        slot.before
      ).unmount;
      await doAction({ tab, action }, () => stopped);
    })();

    return () => {
      stopped = true;
      unmount?.();
    };
  }, [page, relatedRows, tab, action]);

  return <div class="main middle" dangerouslySetInnerHTML={{ __html: pageMarkup(page) }} />;
};

// The titles the page's game shares, as import-guides reads them from its achievements page: only Age of Empires II's
// has two alike
const sharedTitlesOf = (page: Page) =>
  gameOf(pages[page].html) === gameOf(ageOfEmpiresAchievementsPage)
    ? (readSharedTitles(parsed(ageOfEmpiresAchievementsPage)) ?? [])
    : [];

// A page as shown: an achievements list with its side column beside its main
const pageMarkup = (page: Page): string => {
  const { html, sideColumn } = pages[page] as { html: string; sideColumn?: string };
  return sideColumn ? `${siteMarkup(html)}${siteMarkup(sideColumn)}` : siteMarkup(html);
};

// The page's captured CSS, with its side column's for a list
const sitePageOf = (page: Page): string => {
  const { html, sideColumn } = pages[page] as { html: string; sideColumn?: string };
  return sideColumn ? withSiteCssOf(html, sideColumn) : html;
};

// The game's name as the feature reads it, from the page's game link
const gameOf = (html: string): string =>
  GamesRegex.Extract.gameName(
    new DOMParser().parseFromString(html, 'text/html').querySelector<HTMLAnchorElement>(gameLink)?.href ?? ''
  );

// The page's Related Achievements and Trophies rows with guides, as import-guides reads them from its late side column
// (a story page keeps that section in place); none on a page without it
const relatedRowsOf = (page: Page) => readRelatedRows(parsed(pages[page].html), 'https://www.trueachievements.com/');

const loadRelatedRows = (page: Page, rows: PageProps['relatedRows']) =>
  ({
    read: () => Promise.resolve(relatedRowsOf(page)),
    reading: () => new Promise<ReturnType<typeof relatedRowsOf>>(() => undefined),
    unread: () => Promise.reject(new Error("The rows couldn't be read"))
  })[rows]();

// A guide page's guides as imported (their pictures as the placeholder, under the site's name), without their descriptions
// if the story says so
const importedOn = (key: GuidePage, descriptions: boolean) => {
  const { site: id, url, html } = guidePages[key];
  const guides = site(id)
    .getGuides(new DOMParser().parseFromString(html, 'text/html'), url)
    .map((guide) => ({ ...underSiteName(guide), guide: standInSitePictures(guide.guide) }));

  return descriptions ? guides : guides.map((guide) => ({ ...guide, description: undefined }));
};

const relatedLinks = 'gameAchievementsRelatedGuideUrl';

// The sites' settings, the game's links and the imported guides for a story, and all put back after it, with the
// guide tab an import opens
const setUp = async (args: StoryArgs): Promise<() => void> => {
  const { linked: links, tab, action } = args;
  const page = pageOf(args);
  // Without its guides' descriptions, nothing tells those sharing a title apart (Persian Victory), so the page asks
  // which is its and the list's count leaves them out
  const descriptions = page !== 'titleToChoose' && page !== 'titleToChooseList';
  const game = gameOf(pages[page].html);
  // Imported in the selected tab: its site's page is linked but not imported, the others as `linked` says
  const toImport = (id: string) => importsPage(action) && id === tab;
  const isImported = (id: string, index: number) =>
    !toImport(id) && (links === 'imported' || (links === 'some' && index % 2 === 0));
  const { guides, noGuide } = pages[page] as { guides: GuidePage[]; noGuide?: GuidePage };
  const linked = [
    ...guides.filter((key) => links !== 'none' || toImport(guidePages[key].site)),
    ...(noGuide && toImport(guidePages[noGuide].site) ? [noGuide] : [])
  ];
  const imported = guides.filter((key, index) => isImported(guidePages[key].site, index));
  const relatedSiteOf = (url: string) =>
    relatedSites.find(({ id }) => new URL(url).hostname.endsWith(`${id}.com`))?.id ?? '';
  const relatedImported = Object.keys(relatedPages).filter((url, index) => isImported(relatedSiteOf(url), index));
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
      Object.entries(relatedPages)
        .filter(([url]) => relatedSiteOf(url) === 'trueachievements')
        .map(([url, html]) => [
          url,
          action === 'importing' ? null : action === 'importFailed' ? new Error('The page did not load') : html
        ])
    )
  );
  guideSites.forEach((guideSite) =>
    setGuideLinks(
      guideSite.setting,
      game,
      linked.filter((key) => guidePages[key].site === guideSite.id).map((key) => importedGuidesKey(guidePages[key].url))
    )
  );
  // Nothing chosen yet between guides sharing a title, as a choice is saved
  const forgetChoices = () =>
    Object.values(guidePages).forEach(({ url }) => forgetPickedGuides(importedGuidesKey(url)));
  forgetChoices();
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
    if (action === 'importing') {
      return undefined;
    }
    if (action === 'importFailed') {
      return 'closes';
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
      forgetChoices,
      () => guideSites.forEach((guideSite) => setGuideLinks(guideSite.setting, game, [])),
      () => Object.values(guidePages).forEach(({ url }) => void importedGuides.delete(importedGuidesKey(url))),
      () => setGuideLinks(relatedLinks, game, []),
      () => Object.keys(relatedPages).forEach((url) => void importedGuides.delete(pageKey(url)))
    ]);
};

const onAnAchievement = { arg: 'show', eq: 'achievement' };

const meta = {
  title: 'Game/Extra Guides/ImportGuides',
  render: (args: StoryArgs) => (
    <ExtraGuidesPage page={pageOf(args)} relatedRows={args.relatedRows ?? 'read'} tab={args.tab} action={args.action} />
  ),
  decorators: [fromArgs.decorator],
  beforeEach: [fromArgs.beforeEach, eachRun(({ args }) => setUp(args))],
  parameters: { sitePage: (args: StoryArgs) => sitePageOf(pageOf(args)) },
  args: {
    show: 'achievement',
    achievement: 'playedWithGuides',
    list: 'playedList',
    showXboxAchievementGuides: true,
    showPlaystationTrophyGuides: true,
    showGamertagNationGuides: true,
    showPsnProfilesGuides: true,
    showRelatedTrueAchievementsGuides: true,
    showRelatedTrueTrophiesGuides: true,
    showRelatedTrueSteamAchievementsGuides: true,
    linked: 'imported',
    relatedRows: 'read',
    tab: 'xbox-achievements',
    action: 'nothing'
  } as StoryArgs,
  argTypes: {
    show: choice('Page', 'Kind of page', {
      achievement: "An achievement's page",
      list: "A game's achievements list"
    }),
    achievement: choice(
      'Page',
      'Page',
      {
        playedWithGuides:
          "LEGO Pirates, Did everybody see that?: won, with solutions; a guide on every site, Gamertag Nation's as an older version imported it (no votes)",
        playedNoGuide: 'G-Force, G-Force Agent: won, no solutions of its own; nothing on PSNProfiles',
        notPlayedWithGuides:
          'Age of Empires II, Aztec Victory: not played, with solutions; no guide on PlaystationTrophies',
        notPlayedNoGuide:
          'Thor, Savior of Asgard: not played, no solutions of its own; no guide on Gamertag Nation, nothing on PSNProfiles',
        titleShared:
          "Age of Empires II, Persian Victory: two share the title, XboxAchievements' and PSNProfiles' guides for it are told by their descriptions, and Gamertag Nation's asks to be linked",
        titleToChoose:
          "Age of Empires II, Persian Victory: two share the title, and it asks which of XboxAchievements' guides is its",
        relatedGuides: 'GTA V, A Friendship Resurrected: versions with guides on the sister sites',
        severalPages:
          "TUNIC, Bring it to the wrong fight: two guides linked on PSNProfiles, paged with XboxAchievements' and PlaystationTrophies' (one with a video, one with coloured highlights); Gamertag Nation's only guide is for another achievement",
        gtaVi:
          'Grand Theft Auto VI, Capital Offense: not played, with a solution; a guide on every site, two of them on Gamertag Nation',
        gearsOfWar:
          "Gears of War, Inconceivable!: won, with a solution; one guide on XboxAchievements, two on Gamertag Nation, and the game isn't on the PlayStation sites",
        xboxOne:
          "Xbox One, Day One: won, with a solution; its game's only achievement, with a guide on XboxAchievements and Gamertag Nation",
        adventureTime: 'Adventure Time, Thank You: not played, with a solution; a guide on XboxAchievements only',
        rayman: 'Rayman Legends Retold, Dynamite: not played, no solutions of its own; a guide on PSNProfiles only',
        asdivineDios: 'Asdivine Dios, Damage Dealer: won, no solutions of its own; a guide on XboxAchievements only',
        vivaPinata: 'Viva Piñata, Garden Value: won, no solutions of its own; a guide on XboxAchievements only'
      },
      onAnAchievement
    ),
    list: choice(
      'Page',
      'Page',
      {
        playedList: 'LEGO Pirates: all won; a guide on every site',
        notPlayedList: 'Thor: not played; no guides on Gamertag Nation, nothing on PSNProfiles',
        titleSharedList:
          "Age of Empires II: two share the title Persian Victory, XboxAchievements' and PSNProfiles' guides are told by their descriptions, and Gamertag Nation's is left out until linked",
        titleToChooseList:
          "Age of Empires II: two share the title Persian Victory, and XboxAchievements' guides are left out until chosen"
      },
      { arg: 'show', eq: 'list' }
    ),
    showXboxAchievementGuides: settingToggle('Show XboxAchievements.com Guides'),
    showPlaystationTrophyGuides: settingToggle('Show PlaystationTrophies.org Guides'),
    showGamertagNationGuides: settingToggle('Show GamertagNation.com Guides'),
    showPsnProfilesGuides: settingToggle('Show PSNProfiles.com Guides'),
    showRelatedTrueAchievementsGuides: settingToggle('Show Related TrueAchievements.com Guides', onAnAchievement),
    showRelatedTrueTrophiesGuides: settingToggle('Show Related TrueTrophies.com Guides', onAnAchievement),
    showRelatedTrueSteamAchievementsGuides: settingToggle(
      'Show Related TrueSteamAchievements.com Guides',
      onAnAchievement
    ),
    linked: choice('State', linkedPagesName, linkedPages),
    relatedRows: choice(
      'State',
      "The achievement's versions on the sister sites",
      { read: 'Read', reading: 'Still being read', unread: "Couldn't be read" },
      onAnAchievement
    ),
    tab: choice('State', selectedTab, {
      ...tabLabels,
      ...Object.fromEntries(relatedSites.map(({ id, label }) => [id, `${label} (on an achievement's page only)`]))
    }),
    action: choice('State', whatsDone, actions)
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// - An achievement's page: not played or won, with or without solutions, its guides at the top of the solutions, or under
//   the site's heading and list where it has none. Persian Victory's game has another by its title: the guides'
//   descriptions tell them apart (`titleShared`; Gamertag Nation gives none, so its tab offers its guide to link), or the page asks which is its (`titleToChoose`). GTA V's A Friendship
//   Resurrected has versions on the sister sites with guides (`relatedGuides`): each site's tab lists them, and their
//   imported guides show at the top of the solutions, the highest scored first, each saying which version it came from
// - A game's achievements list: each row's guide link counts the imported guides too (a row without a count gets a drawn
//   one), and turning a site off puts its counts back. On `titleToChooseList` the two Persian Victory rows leave out the
//   guides nothing tells apart, with a warning linking to the achievement's page
export const OnThePage: Story = {};
