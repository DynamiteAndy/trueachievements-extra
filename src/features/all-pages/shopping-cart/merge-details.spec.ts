import { mergeDetails, mergeOlderDetails, saleHasEnded } from './merge-details';

import type { CartItem, GameStats, IncludedGame } from './types';

const hour = 3_600_000;
const day = 24 * hour;
const now = Date.UTC(2026, 11, 28, 12);

const stats: GameStats = {
  taScore: 100,
  achievements: 10,
  achievementsUrl: null,
  baseGameOnly: false,
  completionTime: null,
  rating: '4.1'
};
const game = (baseGameOnly: boolean): IncludedGame => ({
  ...stats,
  name: 'One',
  url: '/game/One',
  image: null,
  baseGameOnly
});
const base: CartItem = {
  storeId: '9PC1D0103GFF',
  name: 'As added',
  url: 'https://www.trueachievements.com/products/1/One',
  storeUrl: 'https://www.xbox.com/games/store/One/9PC1D0103GFF',
  image: 'added.jpg',
  price: '£6.24',
  oldPrice: '£24.99',
  discount: 75,
  saleEnds: now + 5 * day,
  saleEndsExact: true,
  checkedAt: now - hour,
  stats,
  includedGames: []
};
const merged = (item: Partial<CartItem>, read: Partial<CartItem>): CartItem =>
  mergeDetails({ ...base, ...item }, { ...base, name: 'As read', image: 'read.jpg', checkedAt: now, ...read });

describe('mergeDetails', () => {
  test('should keep the name and picture it was added with, and take up when it was read', () => {
    expect(merged({}, {})).toEqual({ ...base, checkedAt: now });
  });

  test('should take the picture it lacked', () => {
    expect(merged({ image: null }, {}).image).toBe('read.jpg');
  });

  test("should replace a large picture with the game's small one, but not the other way round", () => {
    const small = 'https://www.trueachievements.com/imagestore/0007167800/7167840.jpg';

    expect(merged({}, { image: small }).image).toBe(small);
    expect(merged({ image: small }, {}).image).toBe(small);
  });

  test("should replace a small picture with a product of several games' large one, but not the other way round", () => {
    const small = 'https://www.trueachievements.com/imagestore/0007167800/7167840.jpg';
    const several = { stats: null, includedGames: [game(false)] };

    expect(merged({ ...several, image: small }, several).image).toBe('read.jpg');
    expect(merged(several, { ...several, image: small }).image).toBe(base.image);
    expect(merged({ ...several, image: null }, { ...several, image: small }).image).toBe(small);
  });

  test("should keep its product page rather than take a game's price page", () => {
    const url = 'https://www.trueachievements.com/game/One/price';

    expect(merged({}, { url }).url).toBe(base.url);
    expect(merged({ url }, {}).url).toBe(base.url);
  });

  test('should ignore a price in another currency', () => {
    expect(merged({}, { price: '$7.49', oldPrice: '$29.99', saleEnds: null })).toMatchObject({
      price: '£6.24',
      oldPrice: '£24.99',
      saleEnds: base.saleEnds
    });
  });

  test('should take up a sale price of nothing', () => {
    expect(merged({}, { price: 'Free', discount: 100 })).toMatchObject({ price: 'Free', discount: 100 });
  });

  test('should keep what is known of a sale when a row shows the same price and no more', () => {
    const read = { oldPrice: null, discount: null, saleEnds: null, saleEndsExact: false };

    expect(merged({}, read)).toEqual({ ...base, checkedAt: now });
    expect(merged({ saleEnds: now - 1 }, read)).toMatchObject({ saleEnds: null, saleEndsExact: false });
  });

  test('should drop the sale when the price has gone back up', () => {
    expect(
      merged({}, { price: '£24.99', oldPrice: null, discount: null, saleEnds: null, saleEndsExact: false })
    ).toEqual({
      ...base,
      price: '£24.99',
      oldPrice: null,
      discount: null,
      saleEnds: null,
      saleEndsExact: false,
      checkedAt: now
    });
  });

  test.each([
    { why: 'keep an exact end over a rounded one', read: 5.6 * day, exact: false, expected: 5 * day, isExact: true },
    { why: 'take an exact end', read: 4 * day, exact: true, expected: 4 * day, isExact: true },
    { why: "take another sale's end", read: 12 * day, exact: false, expected: 12 * day, isExact: false }
  ])('should $why', ({ read, exact, expected, isExact }) => {
    expect(merged({}, { saleEnds: now + read, saleEndsExact: exact })).toMatchObject({
      saleEnds: now + expected,
      saleEndsExact: isExact
    });
  });

  test.each([
    { why: 'an exact end', ends: now - hour, exact: true },
    { why: 'a rounded end', ends: now - day - hour, exact: false }
  ])('should take the new end of a sale still on after $why has passed', ({ ends, exact }) => {
    const read = { saleEnds: ends + 30 * hour, saleEndsExact: false };
    const item = merged({ saleEnds: ends, saleEndsExact: exact }, read);

    expect(item).toMatchObject(read);
    expect(saleHasEnded(item, now)).toBe(false);
  });

  test("should keep counts with title updates over the lists', but take the rating", () => {
    expect(merged({}, { stats: { ...stats, achievements: 8, baseGameOnly: true, rating: '4.3' } }).stats).toEqual({
      ...stats,
      rating: '4.3'
    });
    expect(
      merged({ stats: null, includedGames: [game(false)] }, { stats: null, includedGames: [game(true)] })
    ).toMatchObject({ includedGames: [game(false)] });
  });

  test('should keep the figures it has when none were read', () => {
    expect(merged({}, { stats: null }).stats).toEqual(stats);
  });

  describe('when a rating was read but no games', () => {
    const ratingOnly = { stats: { ...stats, taScore: null, achievements: null, rating: '4.3' } };

    test("should keep a game's figures and take the rating", () => {
      const known = { ...stats, achievementsUrl: '/game/One/achievements', completionTime: '2-3 hrs' };

      expect(merged({ stats: known }, ratingOnly).stats).toEqual({ ...known, rating: '4.3' });
    });

    test("should keep a bundle's games", () => {
      const bundle = { stats: null, includedGames: [game(false), game(false)] };

      expect(merged(bundle, ratingOnly)).toMatchObject(bundle);
    });

    test('should take the rating of an item with no figures', () => {
      expect(merged({ stats: null }, ratingOnly).stats).toEqual(ratingOnly.stats);
    });
  });
});

describe('mergeOlderDetails', () => {
  const filled = (item: Partial<CartItem>, read: Partial<CartItem> = {}): CartItem =>
    mergeOlderDetails({ ...base, stats: null, checkedAt: now, ...item }, { ...base, ...read });
  const noSale = { oldPrice: null, discount: null, saleEnds: null, saleEndsExact: false };

  test('should keep the price it was added at, and take what else it lacked', () => {
    expect(filled({ ...noSale, price: '£24.99' })).toEqual({ ...base, ...noSale, price: '£24.99', checkedAt: now });
  });

  test('should take the sale it lacked when the price is the same', () => {
    expect(filled(noSale)).toEqual({ ...base, checkedAt: now });
  });

  test('should not take the end of a sale that has passed', () => {
    expect(filled(noSale, { saleEnds: now - 1 })).toMatchObject(noSale);
  });
});

test.each([
  { ends: null, exact: false, ended: false },
  { ends: 0, exact: true, ended: true },
  { ends: 1, exact: true, ended: false },
  { ends: -day + 1, exact: false, ended: false },
  { ends: -day, exact: false, ended: true }
])('a sale ending $ends ms from now (exact: $exact) has ended: $ended', ({ ends, exact, ended }) => {
  expect(saleHasEnded({ ...base, saleEnds: ends === null ? null : now + ends, saleEndsExact: exact }, now)).toBe(ended);
});
