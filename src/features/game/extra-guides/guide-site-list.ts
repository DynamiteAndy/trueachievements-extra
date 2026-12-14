import { ExternalRegex } from '@ta-x-site';
import { type Setting, settings } from '@ta-x-storage';

import { guideSiteDetails, type GuideSiteDetails } from '../shared';

import { getGamertagNationGuides, getPsnProfilesGuides, getReseroGuides } from './guide-pages';

import type { ImportedGuide } from './imported-guide';

const { extraGuides } = settings.game;

// A guide site as both ends know it: TrueAchievements, where its guides are shown (guide-sites.tsx adds its tab and
// copy), and the site itself, where readGuidePage reads its guide pages. No Preact here, as this also runs on the sites
export type ListedGuideSite = GuideSiteDetails & {
  // Whether the site is turned on in the settings menu
  enabled: Setting<boolean>;
  // Whether a link is one of the site's game guide pages
  isGuidePage: (url: string) => boolean;
  // The site's own guides column, there whether the game has guides or not (its "no guide yet" notice), and missing
  // from Cloudflare's check, which is shown at the same address
  page: string;
  // Every achievement's guide on one of its guide pages
  getGuides: (guideDocument: Document, guideUrl: string) => ImportedGuide[];
};

// The guide sites, in their tabs' order and the order their guides go at the top of an achievement's solutions
export const guideSiteList: ListedGuideSite[] = [
  {
    ...guideSiteDetails['xbox-achievements'],
    enabled: extraGuides.showXboxAchievementGuides,
    isGuidePage: ExternalRegex.Test.xboxAchievementsGuide,
    page: 'section.section .bg-default',
    getGuides: getReseroGuides
  },
  {
    ...guideSiteDetails['gamertag-nation'],
    enabled: extraGuides.showGamertagNationGuides,
    isGuidePage: ExternalRegex.Test.gamertagNationGuide,
    page: '.content',
    getGuides: getGamertagNationGuides
  },
  {
    ...guideSiteDetails['playstation-trophies'],
    enabled: extraGuides.showPlaystationTrophyGuides,
    isGuidePage: ExternalRegex.Test.playstationTrophiesGuide,
    page: 'section.section .bg-default',
    getGuides: getReseroGuides
  },
  {
    ...guideSiteDetails.psnprofiles,
    enabled: extraGuides.showPsnProfilesGuides,
    isGuidePage: ExternalRegex.Test.psnProfilesGuide,
    page: '#sections',
    getGuides: getPsnProfilesGuides
  }
];

// Every Extra Guides tab, the guide sites' and the related sister sites', in the order they and their guides go: each
// platform's sister site, then its guide sites
export const guideTabOrder = [
  'trueachievements',
  'xbox-achievements',
  'gamertag-nation',
  'truetrophies',
  'playstation-trophies',
  'psnprofiles',
  'truesteamachievements'
] as const;
