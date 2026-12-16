import { allConcurrently, timed } from '@ta-x-lib';
import { isFreshArrival, waitForElement } from '@ta-x-page';

import {
  achievementsPage,
  forgetWalkthroughPreview,
  type GameAchievement,
  nameKey,
  readGameAchievements,
  namesWithIds,
  readAchievementRows,
  readManagedPages,
  readRowAchievementIds,
  readWalkthroughPreview,
  repeatedNames,
  sameName,
  selectedWalkthroughId,
  sharedNames,
  walkthroughMarkup
} from '../shared';

import { readGamePlatforms } from './game-platforms';

// The site's platforms by their usual short names, to fit the Achievements panel; Windows is short already
const shortPlatforms: Record<string, string> = {
  'Xbox 360': 'X360',
  'Xbox One': 'XBO',
  'Xbox Series X|S': 'XSX|S',
  'Games For Windows Live': 'GFWL'
};

// The same achievement on another of the walkthrough's games' pages (a game stack's other version): a link of its own,
// labelled with that game's version
export interface OtherVersion {
  // The game's version (versionLabel)
  label: string;
  // The game's name, as the preview gives it
  game: string;
  href: string;
}

// A cell of one of the page's tables, and the link from elsewhere that its name becomes
export interface TableLink {
  cell: HTMLElement;
  link: HTMLAnchorElement;
  href: string;
  // With other versions, the version of the game it links to (versionLabel)
  label?: string;
  others?: OtherVersion[];
}

// An achievement of the walkthrough's games that its achievements table doesn't list yet
interface MissingAchievement {
  name: string;
  href: string;
  label?: string;
  others: OtherVersion[];
}

export interface AchievementLinks {
  links: TableLink[];
  missing: MissingAchievement[];
  // The table the missing rows go in, and its body when it has one
  table: HTMLTableElement;
  body: HTMLTableSectionElement | null;
  // How many rows the table lists once the missing ones are added
  rows: number;
}

// The preview of the walkthrough selected in the page's list, or null when none is
export const selectedWalkthroughPreview = async (): Promise<Document | null> => {
  if (!(await waitForElement(`${walkthroughMarkup.selectedWalkthroughRow} a`))) {
    return null;
  }

  const walkthroughId = selectedWalkthroughId();

  if (!walkthroughId) {
    return null;
  }

  // A post back (a game or editor added or removed, another walkthrough picked) can leave the copy out of date: it's
  // dropped before reading, as the drop on this page's visit (the walkthrough preview's) waits for the page to be parsed
  if (!isFreshArrival()) {
    await forgetWalkthroughPreview(walkthroughId);
  }

  return readWalkthroughPreview(walkthroughId);
};

// A game's achievements and its platforms, read from its achievements page
export interface GamePage {
  achievements: GameAchievement[];
  platforms: string[];
}

export type ReadGamePage = (gameUrl: string) => Promise<GamePage>;

// Reads and parses each game's achievements page once for both of its readers (the merge's ids and the table links).
// A read that fails isn't kept, so the next to ask tries again
export const gamePageReader = (): ReadGamePage => {
  const pages = new Map<string, Promise<GamePage>>();

  return (gameUrl) => {
    let page = pages.get(gameUrl);
    if (!page) {
      page = achievementsPage(gameUrl).then((gameDocument) => ({
        achievements: readGameAchievements(gameDocument),
        platforms: readGamePlatforms(gameDocument)
      }));
      pages.set(gameUrl, page);
      page.catch(() => pages.delete(gameUrl));
    }

    return page;
  };
};

// The achievements table's rows, header rows aside
export const achievementRows = (achievementsPanel: ParentNode): HTMLTableRowElement[] =>
  [...achievementsPanel.querySelectorAll<HTMLElement>(`${walkthroughMarkup.achievementsTable} .c1`)].flatMap(
    (name) => name.closest('tr') ?? []
  );

// Which achievement each of the table's rows is, where its name can't say: the ids of the rows whose name two
// achievements of one of the walkthrough's games share (readRowAchievementIds), and those names. For the table links
// (`everyName`) that's every such name the table lists, as a row listed once still can't say which of the two it is;
// the merge alone only needs the names it lists twice, so nothing is fetched unless it does. When the preview or a
// game's achievements can't be read, no name is known to be shared, so rows are told apart by name, as before. The
// rows' names and pages are read when it's called, before it awaits anything, so a merge started after it doesn't hide
// the repeats or change the pages
export interface RowAchievementIds {
  ids: Map<HTMLTableRowElement, string>;
  names: Set<string>;
}

export const readTableAchievementIds = async (
  achievementsPanel: HTMLElement,
  readPreview: () => Promise<Document | null>,
  readGamePage: ReadGamePage = gamePageReader(),
  everyName = false
): Promise<RowAchievementIds> => {
  const none: RowAchievementIds = { ids: new Map(), names: new Set() };
  const tableRows = achievementRows(achievementsPanel);
  const rows = readAchievementRows(tableRows);
  const listed = everyName ? new Set(rows.map(({ key }) => key)) : repeatedNames(tableRows);
  if (listed.size === 0) {
    return none;
  }

  const preview = await readPreview().catch(() => null);
  const games = preview ? [...preview.querySelectorAll<HTMLAnchorElement>(walkthroughMarkup.previewGameLinks)] : [];
  const found = await allConcurrently(
    'Manage Walkthrough - Achievement Ids - Achievements by Game',
    games.map((game) => ({
      name: `staff:walkthrough:manage-walkthrough:achievement-ids:${game.innerText}`,
      task: async () => (await readGamePage(game.href)).achievements
    })),
    3
  );
  if (games.length === 0 || found.some((achievements) => !achievements)) {
    return none;
  }

  const shared = sharedNames(found as GameAchievement[][]);
  const names = new Set([...listed].filter((key) => shared.has(key)));

  return names.size > 0 ? { ids: await readRowAchievementIds(rows, readManagedPages(document), names), names } : none;
};

// Matches each name in one of the page's tables (its games or its gamers) to the preview's link to it, by name. Each
// link is used once: games can share a name (a walkthrough can list several "Xbox 360 Team" games, each its own), and
// the table's rows carry nothing else to tell them apart (no id or link, and the two lists are in different orders), so
// the rows with one name take that name's links in turn rather than all the first
export const linkNames = (panel: HTMLElement, cells: string, links: HTMLAnchorElement[]): TableLink[] => {
  const unused = [...links];

  return [...panel.querySelectorAll<HTMLElement>(cells)].flatMap((cell) => {
    const index = unused.findIndex((link) => sameName(link.innerText, cell.innerText));
    if (index === -1) {
      return [];
    }

    const [link] = unused.splice(index, 1);
    return [{ cell, link, href: link.href }];
  });
};

// Matches the achievements table's names to the walkthrough's games' achievement pages, and lists the games'
// achievements it's missing. A name on more than one game's page (a game stack's versions) links to the first game's,
// with a link to each other game's beside it. A name two achievements of one game share is matched by the ids its rows
// were given (readTableAchievementIds), where they could be read. Undefined when the panel has no table
export const linkAchievements = async (
  achievementsPanel: HTMLElement,
  walkthroughPreviewDocument: Document,
  { ids, names }: RowAchievementIds = { ids: new Map(), names: new Set() },
  readGamePage: ReadGamePage = gamePageReader()
): Promise<AchievementLinks | undefined> => {
  // Looked up first, so a panel with no table fetches no game's achievements page
  const table = achievementsPanel.querySelector<HTMLTableElement>(`${walkthroughMarkup.achievementsTable} table`);
  if (!table) {
    return undefined;
  }

  const games = [...walkthroughPreviewDocument.querySelectorAll<HTMLAnchorElement>(walkthroughMarkup.previewGameLinks)];
  const gameAchievements = await timed('Manage walkthrough: achievements by game', () =>
    allConcurrently(
      'Manage Walkthrough - Table Links - Achievements by Game',
      games.map((game) => ({
        name: `staff:walkthrough:manage-walkthrough:table-links:achievements:${game.innerText}`,
        task: () => readGamePage(game.href)
      })),
      // Each fetches the game's achievements page, so not all at once
      3
    )
  );

  // A game's version, as its achievements show it: its platforms, short where they have a short name, or its name when
  // its page gives none
  const versionLabel = (game: number): string =>
    gameAchievements[game]?.platforms.map((platform) => shortPlatforms[platform] ?? platform).join('/') ||
    games[game].innerText;

  const body = table.tBodies.item(0);
  // Each cell's text read once, not once per achievement, as a long walkthrough lists many. A name the table lists
  // twice takes its first row
  const cellsByName = new Map<string, HTMLElement>();
  // The rows whose ids were read, by their ids. A name two achievements share whose rows' ids couldn't all be read can't
  // say which row is which, so its rows aren't linked
  const resolved = namesWithIds(achievementRows(achievementsPanel), ids, names);
  const cellsById = new Map<string, HTMLElement>();
  achievementsPanel.querySelectorAll<HTMLElement>(`${walkthroughMarkup.achievementsTable} .c1`).forEach((cell) => {
    const key = nameKey(cell.innerText);
    if (!cellsByName.has(key)) {
      cellsByName.set(key, cell);
    }
    const row = cell.closest('tr');
    const id = row ? ids.get(row) : undefined;
    if (id) {
      cellsById.set(id, cell);
    }
  });

  // Each achievement's entry (from the first game's page to have it), and the games whose links it has, that one first.
  // Keyed by its name and which of the game's achievements of that name it is, so in a game stack each version's second
  // "Inside the Converter" is a version of the first game's second, not its first
  const byName = new Map<string, { entry: TableLink | MissingAchievement; games: Set<number>; first: number }>();
  const links: TableLink[] = [];
  const missing: MissingAchievement[] = [];

  gameAchievements.forEach((found, game) => {
    const seen = new Map<string, number>();
    found?.achievements.forEach(({ title, link, id }) => {
      const key = nameKey(title);
      const nth = seen.get(key) ?? 0;
      seen.set(key, nth + 1);
      const slot = `${key}\n${nth}`;
      const named = byName.get(slot);

      // Another game's achievement of the name is a version of it
      if (named) {
        named.games.add(game);
        (named.entry.others ??= []).push({ label: versionLabel(game), game: games[game].innerText, href: link.href });
        return;
      }

      let entry: TableLink | MissingAchievement;
      // Its row found by its id, or, as the name's other rows were, it isn't listed; neither, while they can't be told
      // apart
      if (names.has(key)) {
        if (!resolved.has(key)) {
          return;
        }
        const cell = cellsById.get(id);
        entry = cell ? { cell, link, href: link.href } : { name: title, href: link.href, others: [] };
      } else if (nth > 0) {
        // Two achievements of one game sharing a name whose rows' ids weren't read: while the table lists neither, both
        // are missing. Once it lists the name, its row can't say which of the two it is, so it links to the first
        const first = byName.get(`${key}\n0`)?.entry;
        if (first && 'cell' in first) {
          return;
        }
        entry = { name: title, href: link.href, others: [] };
      } else {
        const cell = cellsByName.get(key);
        entry = cell ? { cell, link, href: link.href } : { name: title, href: link.href, others: [] };
      }

      if ('cell' in entry) {
        links.push(entry);
      } else {
        missing.push(entry);
      }
      byName.set(slot, { entry, games: new Set([game]), first: game });
    });
  });

  // In a game stack (a name on more than one game's page), an achievement only one version has names its version too,
  // so it doesn't read as every version's
  const named = [...byName.values()];
  if (named.some(({ games: { size } }) => size > 1)) {
    named.forEach(({ entry, first }) => {
      entry.label ??= versionLabel(first);
    });
  }

  return { links, missing, table, body, rows: (body?.querySelectorAll('.c1').length ?? 0) + missing.length };
};
