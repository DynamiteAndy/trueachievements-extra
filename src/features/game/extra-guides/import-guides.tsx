import { fetchOk } from '@ta-x-fetch';
import { timed } from '@ta-x-lib';
import { mount, waitForElement, waitForSideColumnSlot, whenParsed } from '@ta-x-page';
import { reloadOnReturn } from '@ta-x-storage';

import { guideLinkKeys, type GuideSiteId } from '../shared';

import { getAchievement } from './guide-matches';
import { gameLink, loadGuideSite, type LoadedGuideSite } from './guide-site-links';
import { guideSites } from './guide-sites';
import { ImportGuides } from './ImportGuides';
import { pickedGuidesKey } from './picked-guides';
import { readRelatedRows, refreshRelatedGuides, relatedSection, type RelatedRow } from './related-guides';
import { loadSharedTitles, needsSharedTitles } from './shared-titles';

import type { SharedTitles } from './guide-matching';

const noStop = (): void => undefined;

// The last section of the late side column the site fetches (?sbonly=1) and adds to the page, Related section and all
const lateSideColumn = '.main aside > section.follow-us';

// The achievement's Related Achievements and Trophies rows, read from the late side column once the site has added it,
// as Extra Reviews does; fetched only if it never comes
const loadRelatedRows = async (): Promise<RelatedRow[]> => {
  if (relatedSection(document) || (await waitForElement(lateSideColumn))) {
    return readRelatedRows(document, window.location.href);
  }

  const sideColumn = await (await fetchOk(`${window.location.pathname}?sbonly=1`)).text();
  return readRelatedRows(new DOMParser().parseFromString(sideColumn, 'text/html'), window.location.href);
};

// How long the section waits for the game's achievements page, which Cloudflare's check can hold up for a minute
const sharedTitlesWaitMs = 1000;

// The shared titles, or 'reading' if the page hasn't answered in time: the section shows without them, and the guides
// that need them join once it has
const sharedTitlesInTime = (): Promise<SharedTitles> =>
  Promise.race([
    loadSharedTitles(),
    new Promise<SharedTitles>((resolve) => setTimeout(resolve, sharedTitlesWaitMs, 'reading'))
  ]);

// The Extra Guides section, with a tab for each guide site that's turned on (none: no section), above the side
// column's first full section. Each site's links and guide for the achievement are loaded first, so the section and the
// achievement's imported solutions show complete. Mounted whatever the sites' settings, as they apply live
// (ImportGuides reads them); returns the stop, which takes the section and the solutions away
export const importGuides = async (): Promise<() => void> => {
  if (!(await waitForElement(gameLink))) {
    return noStop;
  }

  reloadOnReturn([...guideLinkKeys, pickedGuidesKey]);

  // This achievement's page may be a version whose guides were imported from another version's page
  void whenParsed()
    .then(() => refreshRelatedGuides(document, window.location.href))
    .catch(() => undefined);

  const achievement = await getAchievement();
  // Every site, the ones turned off too, so turning one on shows it at once
  const initialLoaded = Object.fromEntries(
    await timed('Guide sites: load', () =>
      Promise.all(guideSites.map(async (site) => [site.id, await loadGuideSite(site)] as const))
    )
  ) as Record<GuideSiteId, LoadedGuideSite>;

  const shownPages = guideSites.filter(({ enabled }) => enabled.value).flatMap(({ id }) => initialLoaded[id].pages);
  const initialSharedTitles = needsSharedTitles(shownPages, achievement) ? await sharedTitlesInTime() : 'reading';

  const slot = await waitForSideColumnSlot();
  if (!slot) {
    return noStop;
  }

  const root = mount(
    <ImportGuides
      sites={guideSites}
      initialLoaded={initialLoaded}
      achievement={achievement}
      initialSharedTitles={initialSharedTitles}
      loadRelatedRows={loadRelatedRows}
    />,
    slot.parent,
    slot.before
  );

  return root.unmount;
};
