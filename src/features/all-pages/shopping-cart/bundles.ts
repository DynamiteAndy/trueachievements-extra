import type { CartItem } from './types';

// A game's or DLC's address without what follows its name (its achievements or price page), to compare one page with
// another. A DLC keeps its own name, so it isn't taken for its game
const gamePage = (url: string): string => {
  const path = url.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');

  return (/^\/game\/[^/]+(?:\/dlc\/[^/]+)?/i.exec(path)?.[0] ?? path).toLowerCase();
};

// The products in the basket that a game in it on its own is also part of, matched by the game's page: an item from the
// sales list has its product's address, so its achievements address says which game it is
export const bundlesWith = ({ url, storeId, stats, includedGames }: CartItem, items: CartItem[]): CartItem[] => {
  const address = stats?.achievementsUrl ?? url;

  if (!address || includedGames.length > 0) {
    return [];
  }

  const page = gamePage(address);
  return items.filter(
    (item) => item.storeId !== storeId && item.includedGames.some((game) => gamePage(game.url) === page)
  );
};
