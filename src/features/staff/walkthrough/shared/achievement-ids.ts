import { fetchOk } from '@ta-x-fetch';
import { allConcurrently, toInt } from '@ta-x-lib';
import { parsePostback, siteUrl } from '@ta-x-site';

import { nameKey, walkthroughMarkup, walkthroughPagePreviewPath } from './walkthrough-markup';

import type { GameAchievement } from './game-achievements';

// One of a walkthrough's pages: its number, as the achievements table's page column gives it, its title and its id
export type WalkthroughPage = {
  index: string;
  title: string;
  id: string;
};

// The walkthrough's pages as its manage page lists them, numbered in their order. A page whose link can't be read has
// no id
export const readManagedPages = (root: ParentNode): WalkthroughPage[] =>
  [...root.querySelectorAll<HTMLAnchorElement>(`${walkthroughMarkup.pagesTable} tbody .c2 a`)].map((page, index) => ({
    index: (index + 1).toString(),
    title: page.textContent.trim(),
    id: toInt(parsePostback(page.href)?.argument)?.toString() ?? ''
  }));

// An achievements table row, with its name's key and the page it's on (one per row, as the site lists them)
export interface AchievementRow {
  row: HTMLTableRowElement;
  key: string;
  page: string;
}

// The rows as they read now: the manage page's merge later gives a row every page of its achievement
export const readAchievementRows = (rows: HTMLTableRowElement[]): AchievementRow[] =>
  rows.map((row) => ({
    row,
    key: nameKey(row.querySelector('.c1')?.textContent ?? ''),
    page: row.querySelector('.c2')?.textContent.trim() ?? ''
  }));

// The names the achievements table lists more than once: one achievement guided on several pages, or two achievements
// sharing a name. Only these can need their rows' ids
export const repeatedNames = (rows: HTMLTableRowElement[]): Set<string> => {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  readAchievementRows(rows).forEach(({ key }) => (seen.has(key) ? repeated : seen).add(key));

  return repeated;
};

// The names two achievements of one of the walkthrough's games share (Area 86's two "Inside the Converter"): a table
// row with one of them can't say which it is. A game stack's versions of one achievement aren't counted: the table
// links show them as versions of one
export const sharedNames = (gamesAchievements: GameAchievement[][]): Set<string> => {
  const shared = new Set<string>();
  gamesAchievements.forEach((achievements) => {
    const seen = new Set<string>();
    achievements.forEach(({ title }) => {
      const key = nameKey(title);
      (seen.has(key) ? shared : seen).add(key);
    });
  });

  return shared;
};

// Of `names`, those whose every row was given an id (readRowAchievementIds): only these can be matched by id. A row of
// another, whose page's preview couldn't be read, can't be told apart from the name's other rows
export const namesWithIds = (
  rows: HTMLTableRowElement[],
  ids: Map<HTMLTableRowElement, string>,
  names: Set<string>
): Set<string> => {
  const resolved = new Set(names);
  readAchievementRows(rows).forEach(({ row, key }) => {
    if (!ids.has(row)) {
      resolved.delete(key);
    }
  });

  return resolved;
};

// A page's preview, as the server sends it. Not cached: it changes as achievements are given to the page
const readPagePreview = async (pageId: string): Promise<Document> =>
  new DOMParser().parseFromString(
    await (await fetchOk(`${siteUrl}${walkthroughPagePreviewPath(pageId)}`)).text(),
    'text/html'
  );

// The achievements table names an achievement, not which one, so a row with one of `names` can't be told apart from
// another with its name. Each page's preview marks its achievements with their ids (`ap<id>`): those rows' ids are read
// from the previews of the pages they're on, a name's rows on a page taking its achievements there in turn. A row with
// another name isn't looked up, nor one whose page's preview couldn't be read (allConcurrently logs why)
export const readRowAchievementIds = async (
  rows: AchievementRow[],
  pages: WalkthroughPage[],
  names: Set<string>
): Promise<Map<HTMLTableRowElement, string>> => {
  const wanted = rows.filter(({ key }) => names.has(key));
  const pageIds = [...new Set(wanted.flatMap(({ page }) => pages.find(({ index }) => index === page)?.id || []))];

  const previews = await allConcurrently(
    'Walkthrough - Achievement Ids',
    pageIds.map((pageId) => ({
      name: `staff:walkthrough:achievement-ids:${pageId}`,
      task: () => readPagePreview(pageId)
    })),
    // Each fetches a page's preview, so not all at once
    3
  );

  // Each read page's achievements' ids by name, in the page's order
  const idsByPage = new Map<string, Map<string, string[]>>();
  previews.forEach((preview, index) => {
    if (!preview) {
      return;
    }

    const byName = new Map<string, string[]>();
    preview.querySelectorAll<HTMLElement>(walkthroughMarkup.pagePreviewAchievements).forEach((panel) => {
      const key = nameKey(panel.querySelector('.title')?.textContent ?? '');
      byName.set(key, [...(byName.get(key) ?? []), panel.id.slice(2)]);
    });
    idsByPage.set(pageIds[index], byName);
  });

  const ids = new Map<HTMLTableRowElement, string>();
  wanted.forEach(({ row, key, page }) => {
    const pageId = pages.find(({ index }) => index === page)?.id;
    const id = pageId ? idsByPage.get(pageId)?.get(key)?.shift() : undefined;
    if (id) {
      ids.set(row, id);
    }
  });

  return ids;
};
