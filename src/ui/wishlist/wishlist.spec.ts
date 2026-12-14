import * as taxFetch from '@ta-x-fetch';
import { emptyMemoizedFetches, readFixture, required } from '@ta-x-test';

import { wishlistOnSale } from './wishlist';

describe('ui/wishlist', () => {
  const gamerPage = 'https://www.trueachievements.com/gamer/Dynamite+Andy';

  describe('wishlistOnSale', () => {
    let realCache = (): void => undefined;
    beforeEach(() => {
      realCache = emptyMemoizedFetches();
    });
    const answer = (page: string) => vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(page));

    test('should split the listings into the wishlisted items themselves and the products containing them', async () => {
      answer(readFixture('@ta-x-test-views/gamer-wishlist/on-sale.html'));

      const { items, containing } = await wishlistOnSale(gamerPage);

      expect([...items]).toEqual([
        // Obsidian Mirror's own listing ("DLC only")
        '9MZ8F6B0SL7M',
        // Monster Hunter Stories 3, Railway Empire: their "Game" listings
        '9NT1VLG29DG8',
        'BW8JQLJ2GDT8',
        // Rebel Galaxy: a single buy link in its head, no listings
        'C3MVXTCDKT77',
        // RuneScape: Dragonwilds, Starsand Island
        '9P402RWR63H4',
        '9P86LLDCL5CC'
      ]);
      expect([...containing]).toEqual([
        // The Expansion Pass: an add-on, but "2 DLC, 1 on your wishlist"
        '9N2Z26T7355C',
        // The editions and bundles ("Bundle")
        '9PL329PMRF57',
        '9NSF119BSP0M',
        '9PMT3JMG30R1',
        '9N72SM3MH0SR',
        '9P1LG9CJVH72',
        '9NLFW0TMBNVQ'
      ]);
    });

    test('should give nothing for a wishlist with nothing on sale', async () => {
      answer(readFixture('@ta-x-test-views/gamer-wishlist/nothing-on-sale.html'));

      const { items, containing } = await wishlistOnSale(gamerPage);

      expect([items.size, containing.size]).toEqual([0, 0]);
    });

    // Every sale article reads it: only the ids are kept, for an hour, so a later one parses no wishlist page
    test('should keep only the lists of ids, and read them from the cache the next time', async () => {
      realCache();
      const fetchSpy = answer(readFixture('@ta-x-test-views/gamer-wishlist/on-sale.html'));
      const url = `${gamerPage}/wishlist?sale=1`;

      const first = await wishlistOnSale(gamerPage);
      const parse = vi.spyOn(DOMParser.prototype, 'parseFromString');
      const again = await wishlistOnSale(gamerPage);

      expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(url, {});
      expect(parse).not.toHaveBeenCalled();
      expect(again).toEqual(first);
      expect(Object.keys(JSON.parse(required(await taxFetch.memoizedFetches.get(`${url}#store-ids`))))).toEqual([
        'items',
        'containing'
      ]);
      expect(await taxFetch.memoizedFetches.get(url)).toBeNull();
    });
  });
});
