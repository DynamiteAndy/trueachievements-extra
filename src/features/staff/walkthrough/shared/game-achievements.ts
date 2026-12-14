import { fetchSignedOut, MemoizeFetch, memoizedFetches, memoizeFetchDocument, refreshMemoizedFetch } from '@ta-x-fetch';
import { toInt } from '@ta-x-lib';
import { GamesRegex, siteUrl } from '@ta-x-site';

import { readGamePlatforms } from './game-platforms';

export type GameAchievementIcon = {
  /** The achievements page's sprite sheet the icon is on */
  sprite: string;
  /** The icon's position in the sheet */
  index: number;
};

export type GameAchievement = {
  title: string;
  description: string;
  id: string;
  /** Its page, without the id of the gamer signed in, which the achievements page ends its links with */
  href: string;
  icon?: GameAchievementIcon;
};

// What the staff pages use of a game's achievements page
export type GamePage = { achievements: GameAchievement[]; platforms: string[] };

// The achievements page draws its icons from sprite sheets: each row's `span.tile` has a sheet class (sms1, sms2, …)
// whose image is set in an inline <style>, and the row's id starts with its index in that sheet.
const getIconSprites = (gameDocument: Document): Map<string, string> =>
  new Map(
    [...gameDocument.querySelectorAll('style')].flatMap((style) =>
      [...style.textContent.matchAll(/\.(sms\d+)\s*\{[^}]*?url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map(
        ([, sheet, sprite]): [string, string] => [sheet, sprite]
      )
    )
  );

const getIcon = (row: HTMLElement, sprites: Map<string, string>): GameAchievementIcon | undefined => {
  const sheet = row.querySelector('.tile')?.className.match(/\bsms\d+\b/)?.[0];
  const index = Number.parseInt(row.id.split('_')[0], 10);

  const sprite = sheet ? sprites.get(sheet) : undefined;

  return sprite && !Number.isNaN(index) ? { sprite, index } : undefined;
};

const achievementRow = 'main ul.ach-panels li';
const achievementId = (link: HTMLAnchorElement): string => link.pathname.split('/')[1].slice(1);

// A game's achievements, read from its achievements page
export const readGameAchievements = (gameDocument: Document): GameAchievement[] => {
  const sprites = getIconSprites(gameDocument);

  return [...gameDocument.querySelectorAll<HTMLElement>(achievementRow)].flatMap((row) => {
    const link = row.querySelector<HTMLAnchorElement>('a.title');
    if (!link) {
      return [];
    }

    return {
      title: link.textContent.trim(),
      description: row.querySelector('p')?.textContent.trim() ?? '',
      id: achievementId(link),
      href: `${siteUrl}${link.pathname}`,
      icon: getIcon(row, sprites)
    };
  });
};

const readGamePage = (gameDocument: Document): GamePage => ({
  achievements: readGameAchievements(gameDocument),
  platforms: readGamePlatforms(gameDocument)
});

// Read from the page asked for signed out, so none is missing its DLC (fetchSignedOut). Only what's read is kept, not
// the page, so a visit to the page can bring it up to date (updateAchievementsCopy). A page that lists none isn't kept,
// so the next read asks again
const signedOutPages = new MemoizeFetch(async (url) => {
  const page = readGamePage(new DOMParser().parseFromString(await (await fetchSignedOut(url)).text(), 'text/html'));
  if (page.achievements.length === 0) {
    throw new Error('the achievements page lists none signed out');
  }

  return new Response(JSON.stringify(page));
});
const keptAs = (url: string): string => `${url}#staff-achievements`;

// A game's achievements page (its hub, `gameUrl`, doesn't list them), signed in only when signed out is no use
export const getGamePage = async (gameUrl: string): Promise<GamePage> => {
  const url = `${gameUrl.replace(/\/$/, '')}/achievements`;

  try {
    return JSON.parse(await signedOutPages.memoizeFetch(url, {}, { cacheKey: keptAs(url) })) as GamePage;
  } catch {
    return readGamePage(await memoizeFetchDocument(url));
  }
};

// The first of these on the page is the whole game's, whatever its list is set to show; the next is the base game's
const gameTotal = '[title="Maximum achievements"]';

// On a visit to a game's achievements page, its copy is brought up to date from the page shown, read before anything
// waits, as the features change it. Signed in, the page can leave some out (a status, or the DLC choice, which can be
// saved to the account), list the won ones first, and word them as done ("Completed", not "Complete"). So the copy keeps
// those the page doesn't list, its own order, and the description a won one had. The page can't give those for one the
// copy hasn't got, so when the game has gained or lost any, the copy is dropped, for the next read to ask again
export const updateAchievementsCopy = async (): Promise<void> => {
  if (!GamesRegex.Test.achievementsUrl()) {
    return;
  }

  const key = keptAs(`${window.location.origin}${window.location.pathname}`);
  const { achievements, platforms } = readGamePage(document);
  const won = new Set(
    [...document.querySelectorAll<HTMLAnchorElement>(`${achievementRow}.w a.title`)].map(achievementId)
  );
  const total = toInt(document.querySelector(gameTotal)?.textContent);

  const copy = await memoizedFetches.get(key).catch(() => null);
  if (copy === null) {
    return;
  }

  const kept = new Map((JSON.parse(copy) as GamePage).achievements.map((achievement) => [achievement.id, achievement]));
  if (kept.size !== total || achievements.some(({ id }) => !kept.has(id))) {
    await memoizedFetches.delete(key).catch(() => undefined);
    return;
  }

  achievements.forEach((achievement) => {
    const { description } = (won.has(achievement.id) && kept.get(achievement.id)) || achievement;
    kept.set(achievement.id, { ...achievement, description });
  });
  await refreshMemoizedFetch(key, JSON.stringify({ achievements: [...kept.values()], platforms }));
};
