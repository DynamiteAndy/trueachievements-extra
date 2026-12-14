import { readFixtureDocument, required } from '@ta-x-test';

import { buyLinkUrl, storeId } from './store-id';
import { siteUrl } from './urls';

describe('storeId', () => {
  const link = (href: string): HTMLAnchorElement => {
    const anchor = document.createElement('a');
    anchor.setAttribute('href', href);
    return anchor;
  };

  // The sale article spells the address's name part Age-of-Mythology-Retold--Obsidian-Mirror, the wishlist
  // age-of-mythology-retold--obsidian-mirror: only the id is the same
  test("should read the store id at the end of a buy link's store address, in capitals", () => {
    const buyLink = required(
      readFixtureDocument('@ta-x-test-views/sale-article/black-friday-wishlist-dlc.html').querySelector(
        'a[href^="/ext"][href*="Obsidian-Mirror"]'
      )
    );

    expect(storeId(buyLink)).toBe('9MZ8F6B0SL7M');
    expect(storeId(link('/ext?u=https%3A%2F%2Fwww.xbox.com%2Fen-GB%2Fgames%2Fstore%2Fx%2F9mz8f6b0sl7m'))).toBe(
      '9MZ8F6B0SL7M'
    );
  });

  // A few of the site's buy links add a SKU after the id (seen on the Black Friday sale's in-game currency)
  test('should read the store id before a SKU at the end of the address', () => {
    const address = 'https://www.xbox.com/games/store/NAEU-TERA-Coin-1000/9N5DLKQ7W3QX/0010';

    expect(storeId(link(`/ext?u=${encodeURIComponent(address)}`))).toBe('9N5DLKQ7W3QX');
  });

  test.each([
    ['a buy link whose store address has no id', '/ext?u=https%3A%2F%2Fwww.xbox.com%2Fgames%2Fstore%2Fx%2F0010'],
    ['a game link', '/game/Rebel-Galaxy/achievements'],
    ['a product link', '/products/60067/DEATHLOOP-Deluxe-Pack'],
    ['a buy link without a store address', '/ext'],
    ['a buy link whose store address is not an address', '/ext?u=not%20an%20address'],
    ['a buy link whose store address has no path', '/ext?u=https%3A%2F%2Fwww.xbox.com']
  ])('should give null for %s', (_, href) => {
    expect(storeId(link(href))).toBeNull();
  });

  test('should give null for no link, or a link with no address', () => {
    expect(storeId(null)).toBeNull();
    expect(storeId(document.createElement('a'))).toBeNull();
  });
});

describe('buyLinkUrl', () => {
  test("should give the buy link the site's own price page has for a store address", () => {
    const href = required(
      required(
        readFixtureDocument('@ta-x-test-views/xbox-store/price-page.html').querySelector('a[href^="/ext?"]')
      ).getAttribute('href')
    );
    const address = required(new URL(href, siteUrl).searchParams.get('u'));

    expect(buyLinkUrl(address)).toBe(`${siteUrl}${href}`);
  });
});
