import { bundlesWith } from './bundles';
import { bundle, cartItem, stats } from './shopping-cart.spec-helpers';

describe('all-pages/shopping-cart/bundles', () => {
  const now = Date.now();
  const inBundle = bundle(now);

  test.each([
    '/game/Gears-of-War-4/achievements',
    '/game/Gears-of-War-4/price',
    'https://www.trueachievements.com/game/gears-of-war-4'
  ])('should find the product a game is also in, from its page %s', (url) => {
    const game = cartItem(now, { url, stats: null });

    expect(bundlesWith(game, [game, inBundle])).toEqual([inBundle]);
  });

  test("should find the product a game is also in when its own page is its product's", () => {
    const game = cartItem(now, { url: '/products/715/Gears-of-War-4' });

    expect(bundlesWith(game, [game, inBundle])).toEqual([inBundle]);
  });

  test('should tell a DLC from its game', () => {
    const dlcUrl = '/game/Gears-of-War-4/dlc/Season-Pass';
    const dlc = cartItem(now, { storeId: '9PDLC0000001', stats: stats({ achievementsUrl: dlcUrl }) });
    const pack = bundle(now, {
      storeId: '9PPACK000001',
      includedGames: [{ name: 'Season Pass', url: dlcUrl, image: null, ...stats({ achievementsUrl: dlcUrl }) }]
    });
    const game = cartItem(now);
    const items = [game, dlc, inBundle, pack];

    expect(bundlesWith(dlc, items)).toEqual([pack]);
    expect(bundlesWith(game, items)).toEqual([inBundle]);
  });

  test.each([
    { name: 'a game in none', item: cartItem(now, { url: '/game/Tunic/achievements', stats: null }) },
    { name: 'an item with no page', item: cartItem(now, { url: null, stats: null }) },
    { name: 'the product itself', item: inBundle }
  ])('should find none for $name', ({ item }) => {
    expect(bundlesWith(item, [item, inBundle])).toEqual([]);
  });
});
