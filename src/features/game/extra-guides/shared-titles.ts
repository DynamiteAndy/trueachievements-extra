import { fetchOk, fetchSignedOut, MemoizeFetch, parsePage, type MemoizedFetchOptions } from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import { whenParsed } from '@ta-x-page';
import { allAchievementsShown, GamesRegex, pageParam, siteUrl } from '@ta-x-site';

import { rowAchievement } from './guide-matches';
import { hasContent, type GuideAchievement, type SharedTitles } from './guide-matching';
import { getGameName, type LinkedPage } from './guide-site-links';

// The achievements on a game's achievements page that share their title with another (a game's and its DLC's); null on
// a page that can't say, as it lists none, or only some: the DLC choice saved to the account (Owned or None, not All)
// leaves the rest out, at the page's plain address too
export const readSharedTitles = (page: Document): GuideAchievement[] | null => {
  const achievements = [...page.querySelectorAll('ul.ach-panels > li')].flatMap((row) => rowAchievement(row) ?? []);
  if (achievements.length === 0 || page.querySelector('#optAllDLC')?.hasAttribute('checked') === false) {
    return null;
  }

  const byTitle = Map.groupBy(achievements, ({ title }) => title);
  return [...byTitle.values()].filter((sharing) => sharing.length > 1).flat();
};

const readResponse = async (response: Response): Promise<GuideAchievement[] | null> =>
  readSharedTitles(parsePage(await response.text()));

// Only those are kept, not the whole page. It's asked for signed out, as the server applies the DLC choice saved to the
// account before it sends the page, and signed in only when that's no use: refused, or listing nothing. A page that
// can't say isn't kept, so the next page asks again. (memoizeFetchExtract would have a visit to the page write over
// what's kept, with nothing where the saved choice cuts it short)
const keptTitles = new MemoizeFetch(async (url) => {
  const signedOut = await fetchSignedOut(url)
    .then(readResponse)
    .catch(() => null);
  const sharedTitles = signedOut ?? (await readResponse(await fetchOk(url)));
  if (!sharedTitles) {
    throw new Error("the game's achievements page doesn't list them all");
  }

  return new Response(JSON.stringify(sharedTitles));
});
const keptAs = (url: string): MemoizedFetchOptions => ({ cacheKey: `${url}#shared-titles` });

// The shared titles read from the open page, and kept for the game's other pages, when it's the game's achievements page
// with every achievement on it; null otherwise. Filtered (?filter=1), or set to Won or Not Won (which keeps its
// address), it lists only some
const readOpenPage = async (url: string): Promise<GuideAchievement[] | null> => {
  if (!GamesRegex.Test.achievementsUrl() || pageParam('filter') !== null) {
    return null;
  }

  await whenParsed();
  const sharedTitles = allAchievementsShown() === false ? null : readSharedTitles(document);
  if (sharedTitles) {
    void keptTitles.updateMemoizedFetch(url, JSON.stringify(sharedTitles), keptAs(url));
  }

  return sharedTitles;
};

// The game's achievements that share their title with another, from its achievements page: the open one, else a fetch.
// One read at a time: while the page is slow to answer, the section shows without it and asks again
let reading: Promise<SharedTitles> | null = null;
export const loadSharedTitles = (): Promise<SharedTitles> => {
  reading ??= (async () => {
    const url = `${siteUrl}/game/${getGameName()}/achievements`;

    try {
      return (await readOpenPage(url)) ?? JSON.parse(await keptTitles.memoizeFetch(url, {}, keptAs(url)));
    } catch (error) {
      logger.warn('import-guides', "the game's achievements couldn't be read, so guides may ask to be linked", error);
      return 'unread';
    }
  })().finally(() => {
    reading = null;
  });

  return reading;
};

// Whether any page has a guide the shared titles could matter to: one with the achievement's title, or on a game's list
// any at all. Most games have no copied guides, so their achievements page isn't fetched
export const needsSharedTitles = (pages: LinkedPage[], achievement: GuideAchievement | null): boolean =>
  pages.some(({ guides }) =>
    guides?.some((guide) => (!achievement || guide.title === achievement.title) && hasContent(guide))
  );
