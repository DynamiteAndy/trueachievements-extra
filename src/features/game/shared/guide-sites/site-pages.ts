import { ExternalRegex } from '@ta-x-site';

import type { GuideLinkSetting } from './guide-links';

// The guide sites, by their tab id
export type GuideSiteId = 'xbox-achievements' | 'playstation-trophies' | 'gamertag-nation' | 'psnprofiles';
// The guide sites that review games too (PSNProfiles doesn't)
export type ReviewSiteId = Exclude<GuideSiteId, 'psnprofiles'>;

// A guide site as its guides and its reviews both know it
export interface GuideSiteDetails<Id extends GuideSiteId = GuideSiteId> {
  // The site's tab id (its panel's id is ta-x-tabs-group-<n>-<id>, tab-ids.ts)
  id: Id;
  // The site's host, which its pages' hostnames end with
  host: string;
  // The site's home page, and its name as its address (e.g. XboxAchievements.com), which its copy links
  url: string;
  domain: string;
  // The site's tab's name
  label: string;
  // The site's name in a copied guide's or review's gamer column, as it writes it
  name: string;
  // Where the game's linked pages are kept: one link per page serves both its guides and its review
  setting: GuideLinkSetting;
  // Whether a game can link several pages (a collection on Xbox, e.g. Metal Gear Solid HD Edition, can be a game per
  // part on PlayStation); otherwise a new link replaces it
  multiple: boolean;
}

export const guideSiteDetails: { [Id in GuideSiteId]: GuideSiteDetails<Id> } = {
  'xbox-achievements': {
    id: 'xbox-achievements',
    host: 'xboxachievements.com',
    url: 'https://www.xboxachievements.com/',
    domain: 'XboxAchievements.com',
    label: 'Xbox Achievements',
    name: 'XboxAchievements',
    setting: 'gameAchievementsXboxAchievementsGuideUrl',
    multiple: false
  },
  'playstation-trophies': {
    id: 'playstation-trophies',
    host: 'playstationtrophies.org',
    url: 'https://www.playstationtrophies.org/',
    domain: 'PlaystationTrophies.org',
    label: 'Playstation Trophies',
    name: 'Playstation Trophies',
    setting: 'gameAchievementsPlaystationTrophiesGuideUrl',
    multiple: true
  },
  'gamertag-nation': {
    id: 'gamertag-nation',
    host: 'gamertagnation.com',
    url: 'https://www.gamertagnation.com/',
    domain: 'GamertagNation.com',
    label: 'Gamertag Nation',
    name: 'Gamertag Nation',
    setting: 'gameAchievementsGamertagNationGuideUrl',
    multiple: false
  },
  psnprofiles: {
    id: 'psnprofiles',
    host: 'psnprofiles.com',
    url: 'https://psnprofiles.com/',
    domain: 'PSNProfiles.com',
    label: 'PSNProfiles',
    name: 'PSNProfiles',
    setting: 'gameAchievementsPsnProfilesGuideUrl',
    // A game's guides are each one author's, and a DLC pack's guide is a guide of its own
    multiple: true
  }
};

interface GuideSitePages {
  // A link's guide page and review page on the site, or null for an address that isn't one of its pages for a game
  guidePage: (url: string) => string | null;
  reviewPage: (url: string) => string | null;
}

// A site whose pages for a game all start /game/<slug>/: any of them (its overview, achievements, guide or review) gives
// both its guide page and its review page
const gamePages = (site: GuideSiteId, guidePath: string, reviewPath: string): GuideSitePages => {
  const { host } = guideSiteDetails[site];
  const origin = `https://www.${host}`;
  const page = (path: string) => (url: string) => {
    const slug = ExternalRegex.Extract.gameSlug(host, url);
    return slug === null ? null : `${origin}/game/${slug}/${path}`;
  };

  return { guidePage: page(guidePath), reviewPage: page(reviewPath) };
};

// Where each site keeps a game's guides and review: XboxAchievements and PlaystationTrophies (the Resero Network) share
// their paths, Gamertag Nation has its own. A PSNProfiles guide is its own page, one of several a game can have, known
// by its id (the site sends /guide/<id> and the www. address on to the guide's full address), and the site has no
// reviews
const guideSitePages: Record<GuideSiteId, GuideSitePages> = {
  'xbox-achievements': gamePages('xbox-achievements', 'guide/', 'review/'),
  'playstation-trophies': gamePages('playstation-trophies', 'guide/', 'review/'),
  'gamertag-nation': gamePages('gamertag-nation', 'guides', 'reviews'),
  psnprofiles: {
    guidePage: (url) => {
      const id = ExternalRegex.Extract.psnProfilesGuideId(url);
      return id === null ? null : `https://psnprofiles.com/guide/${id}`;
    },
    reviewPage: () => null
  }
};

// One link serves a game's guides and its review. Null for an address that isn't one of the site's pages for a game
export const guidePageFor = (site: GuideSiteId, url: string): string | null => guideSitePages[site].guidePage(url);

export const reviewPageFor = (site: GuideSiteId, url: string): string | null => guideSitePages[site].reviewPage(url);

// A Gamertag Nation link without the session id the site adds to its links
export const withoutSessionId = (href: string): string => {
  const url = new URL(href);
  url.searchParams.delete('s');
  return url.href;
};
