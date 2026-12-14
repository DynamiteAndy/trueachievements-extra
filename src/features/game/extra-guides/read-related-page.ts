import { whenParsed } from '@ta-x-page';

import { readPageUrl } from '../shared';

import { handOverRelatedGuides, relatedSiteFor } from './related-guides';

// TrueTrophies or TrueSteamAchievements (matched only for their achievement pages), not TrueAchievements itself
export const isOtherSisterSite = (hostname: string = window.location.hostname): boolean => {
  const site = relatedSiteFor(hostname);
  return site !== undefined && site.id !== 'trueachievements';
};

// Runs on another sister site's achievement page: hands its solutions over to TrueAchievements, where an import of
// related guides opened it
export const readRelatedPage = async (): Promise<void> => {
  const site = relatedSiteFor(window.location.hostname);

  if (!site || !site.enabled.peek()) {
    return;
  }

  await whenParsed();
  handOverRelatedGuides(document, readPageUrl());
};
