import { fetchOk } from '@ta-x-fetch';
import { allConcurrently } from '@ta-x-lib';
import { siteUrl } from '@ta-x-site';

import { nameKey, postbackId, walkthroughMarkup, walkthroughPagePreviewPath } from './walkthrough-markup';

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
    id: postbackId(page) ?? ''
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
const sharedNames = (gamesAchievements: GameAchievement[][]): Set<string> => {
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
const readRowAchievementIds = async (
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

// What tells a table's rows apart where their names can't: the names two achievements of one game share, and the ids read
// for their rows
export interface RowAchievementIds {
  ids: Map<HTMLTableRowElement, string>;
  names: Set<string>;
}

// Every row told apart by its name
export const byNameAlone: RowAchievementIds = { ids: new Map(), names: new Set() };

// Reads the ids of the rows whose name two achievements of one of the games share. `listed` are the names to look at;
// nothing is fetched unless one of them is shared. The rows are as the site lists them, before any merge
export const readSharedNameIds = async (
  rows: AchievementRow[],
  pages: WalkthroughPage[],
  gamesAchievements: GameAchievement[][],
  listed = new Set(rows.map(({ key }) => key))
): Promise<RowAchievementIds> => {
  const shared = sharedNames(gamesAchievements);
  const names = new Set([...listed].filter((key) => shared.has(key)));

  return names.size > 0 ? { ids: await readRowAchievementIds(rows, pages, names), names } : byNameAlone;
};

// The same for each row of one achievement: its id, or its name where that's enough. Undefined for a row whose name two
// achievements share and whose id couldn't be read: it could be either
export const rowIdentity = ({ row, key }: AchievementRow, { ids, names }: RowAchievementIds): string | undefined => {
  const id = ids.get(row);
  return id ? `#${id}` : names.has(key) ? undefined : key;
};

// Finds an achievement's row, its first when it's on several. 'unknown' for a name two achievements share while any of
// its rows has no id: that row could be either's
export const rowFinder = (
  rows: AchievementRow[],
  rowIds: RowAchievementIds
): ((achievement: Pick<GameAchievement, 'title' | 'id'>) => HTMLTableRowElement | 'unknown' | undefined) => {
  // Each row read once, not once per achievement, as a long walkthrough lists many
  const byIdentity = new Map<string, HTMLTableRowElement>();
  const unknown = new Set<string>();
  rows.forEach((row) => {
    const identity = rowIdentity(row, rowIds);
    if (identity === undefined) {
      unknown.add(row.key);
    } else if (!byIdentity.has(identity)) {
      byIdentity.set(identity, row.row);
    }
  });

  return ({ title, id }) => {
    const key = nameKey(title);
    return unknown.has(key) ? 'unknown' : byIdentity.get(rowIds.names.has(key) ? `#${id}` : key);
  };
};
