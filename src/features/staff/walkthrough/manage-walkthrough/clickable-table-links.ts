import { allConcurrently, timed } from '@ta-x-lib';
import { isFreshArrival, waitForElement } from '@ta-x-page';

import {
  achievementsPage,
  forgetWalkthroughPreview,
  nameKey,
  readGameAchievements,
  readWalkthroughPreview,
  sameName,
  selectedWalkthroughId,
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
// with a link to each other game's beside it. Undefined when the panel has no table
export const linkAchievements = async (
  achievementsPanel: HTMLElement,
  walkthroughPreviewDocument: Document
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
        task: async () => {
          // Read and parsed once for both
          const page = await achievementsPage(game.href);
          return { achievements: readGameAchievements(page), platforms: readGamePlatforms(page) };
        }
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
  achievementsPanel.querySelectorAll<HTMLElement>(`${walkthroughMarkup.achievementsTable} .c1`).forEach((cell) => {
    const key = nameKey(cell.innerText);
    if (!cellsByName.has(key)) {
      cellsByName.set(key, cell);
    }
  });

  // Each name's entry (from its first game's page), and the games whose links it has, that one first
  const byName = new Map<string, { entry: TableLink | MissingAchievement; games: Set<number>; first: number }>();
  const links: TableLink[] = [];
  const missing: MissingAchievement[] = [];
  // The second of two achievements one game names alike, with its game, to label in a game stack like the first
  const alike: { entry: MissingAchievement; game: number }[] = [];

  gameAchievements.forEach((found, game) => {
    found?.achievements.forEach(({ title, link }) => {
      const key = nameKey(title);
      const named = byName.get(key);

      if (named) {
        if (!named.games.has(game)) {
          named.games.add(game);
          named.entry.label ??= versionLabel(named.first);
          (named.entry.others ??= []).push({ label: versionLabel(game), game: games[game].innerText, href: link.href });
        } else if (!('cell' in named.entry)) {
          // Two achievements of one game sharing a name: while the table lists neither, both are missing
          const entry = { name: title, href: link.href, others: [] };
          missing.push(entry);
          alike.push({ entry, game });
        }
        // Once the table lists the name, its row can't say which of the two it is, so it links to the first
        return;
      }

      const cell = cellsByName.get(key);
      let entry: TableLink | MissingAchievement;
      if (cell) {
        entry = { cell, link, href: link.href };
        links.push(entry);
      } else {
        entry = { name: title, href: link.href, others: [] };
        missing.push(entry);
      }
      byName.set(key, { entry, games: new Set([game]), first: game });
    });
  });

  // In a game stack (a name on more than one game's page), an achievement only one version has names its version too,
  // so it doesn't read as every version's
  const named = [...byName.values()];
  if (named.some(({ games: { size } }) => size > 1)) {
    [...named.map(({ entry, first }) => ({ entry, game: first })), ...alike].forEach(({ entry, game }) => {
      entry.label ??= versionLabel(game);
    });
  }

  return { links, missing, table, body, rows: (body?.querySelectorAll('.c1').length ?? 0) + missing.length };
};
