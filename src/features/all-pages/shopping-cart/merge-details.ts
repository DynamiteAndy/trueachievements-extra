import { durationMs } from '@ta-x-lib';

import { inexactEndMs, isProductPage, sameCurrency } from './product-fields';

import type { CartItem, GameStats } from './types';

// "10 days" read on two days, or beside the exact time, comes out up to a day and a bit apart for the same sale
const sameSaleMs = durationMs({ value: 36, period: 'hours' });

// Whether the item's sale is over. An end worked out from "10 days" gets a day's grace, as it can be that far out
export const saleHasEnded = ({ saleEnds, saleEndsExact }: CartItem, now: number): boolean =>
  saleEnds !== null && now >= saleEnds + (saleEndsExact ? 0 : inexactEndMs);

type Price = Pick<CartItem, 'price' | 'oldPrice' | 'discount' | 'saleEnds' | 'saleEndsExact'>;

const mergedEnd = (item: CartItem, read: CartItem): Pick<Price, 'saleEnds' | 'saleEndsExact'> => {
  const { saleEnds, saleEndsExact } = item;
  const known = { saleEnds, saleEndsExact };
  // An end that has passed is never kept: a sale still showing after it has been extended
  const hasEnded = saleHasEnded(item, read.checkedAt);

  if (read.saleEnds === null) {
    // A page that shows the same price but no end leaves the one known
    return read.price === item.price && !hasEnded ? known : { saleEnds: null, saleEndsExact: false };
  }

  return !read.saleEndsExact && !hasEnded && saleEnds !== null && Math.abs(saleEnds - read.saleEnds) < sameSaleMs
    ? known
    : { saleEnds: read.saleEnds, saleEndsExact: read.saleEndsExact };
};

const mergedPrice = (item: CartItem, read: CartItem): Price => {
  const samePrice = item.price === read.price;

  return {
    price: read.price,
    oldPrice: read.oldPrice ?? (samePrice ? item.oldPrice : null),
    discount: read.discount ?? (samePrice ? item.discount : null),
    ...mergedEnd(item, read)
  };
};

const hasFigures = (stats: GameStats | null): boolean =>
  stats !== null && (stats.taScore !== null || stats.achievements !== null);

const mergedGames = (item: CartItem, read: CartItem): Pick<CartItem, 'stats' | 'includedGames'> => {
  if (read.includedGames.length > 0) {
    // The lists' counts leave out title updates, so figures read from the product's page stay
    const listed = read.includedGames.some(({ baseGameOnly }) => baseGameOnly);
    const full = item.includedGames.length > 0 && item.includedGames.every(({ baseGameOnly }) => !baseGameOnly);

    return { stats: null, includedGames: listed && full ? item.includedGames : read.includedGames };
  }

  if (!read.stats) {
    return { stats: item.stats, includedGames: item.includedGames };
  }

  // A page that shows a rating but no games says nothing of the ones known
  if (!hasFigures(read.stats) && (hasFigures(item.stats) || item.includedGames.length > 0)) {
    return {
      stats: item.stats && { ...item.stats, rating: read.stats.rating ?? item.stats.rating },
      includedGames: item.includedGames
    };
  }

  const keepsCounts =
    item.stats !== null && item.stats.achievements !== null && !item.stats.baseGameOnly && read.stats.baseGameOnly;
  const stats = keepsCounts && item.stats ? item.stats : read.stats;

  return { stats: { ...stats, rating: read.stats.rating ?? item.stats?.rating ?? null }, includedGames: [] };
};

// The small pictures the site has beside its games
const isGamePicture = (url: string): boolean => url.includes('/imagestore/');

// A game has its small picture and a product of several games its own large one. The right kind replaces the other, and
// otherwise an item keeps the picture it was added with
const mergedImage = (item: CartItem, read: CartItem, severalGames: boolean): string | null => {
  const isRight = (url: string | null): boolean => url !== null && isGamePicture(url) !== severalGames;

  return !isRight(item.image) && isRight(read.image) ? read.image : (item.image ?? read.image);
};

// The item brought up to date with what was read of the same product. It keeps the name it was added by
export const mergeDetails = (item: CartItem, read: CartItem): CartItem => {
  const games = mergedGames(item, read);

  return {
    ...item,
    url: isProductPage(read.url) || !isProductPage(item.url) ? (read.url ?? item.url) : item.url,
    image: mergedImage(item, read, games.includedGames.length > 0),
    // A price in another currency is another region's, not a change
    ...(sameCurrency(item.price, read.price) ? mergedPrice(item, read) : {}),
    ...games,
    checkedAt: read.checkedAt
  };
};

// The item filled in from an answer read before it was: the price stays as its row showed it, and so does the sale unless
// the answer is of the same one, still on
export const mergeOlderDetails = (item: CartItem, read: CartItem): CartItem => {
  const { price, oldPrice, discount, saleEnds, saleEndsExact, checkedAt } = item;
  const sameSale = price === read.price && !saleHasEnded(read, checkedAt);

  return {
    ...mergeDetails(item, read),
    ...(sameSale ? {} : { price, oldPrice, discount, saleEnds, saleEndsExact }),
    checkedAt
  };
};

// A game's price page can be selling another edition of it than the item. The price, picture and rating are then that
// edition's, but the game's own figures are the same
export const mergeGameOnly = (item: CartItem, read: CartItem): CartItem =>
  item.stats || item.includedGames.length > 0 || !read.stats
    ? item
    : { ...item, stats: { ...read.stats, rating: null } };
