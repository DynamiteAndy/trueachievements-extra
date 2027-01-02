import { find, readFixture, readFixtureDocument, setHtml, useFakeTimers } from '@ta-x-test';

import { findBuyRows, regionPrice } from './buy-rows';
import * as lookupTerms from './lookup-terms';

import type { CartItem } from './types';

const site = 'https://www.trueachievements.com';
const now = Date.UTC(2026, 11, 28, 12);
const day = 86_400_000;

// A page as someone in the region sees it
const setPage = (path: string, url: string, region = '2'): void => {
  setHtml(path, { url });
  vi.spyOn(document, 'cookie', 'get').mockReturnValue(`ContentRecordRegionID=${region}`);
};

const item = (name: string): CartItem => {
  const row = findBuyRows(document).find(({ seed }) => seed.item.name === name);
  if (!row) {
    throw new Error(`No row for ${name}`);
  }
  return row.seed.item;
};

// A buy link as it would be for another product, or the same one at another address
const sellAt = (buyLink: Element, address: string): void =>
  buyLink.setAttribute('href', `/ext?u=${encodeURIComponent(address)}`);

beforeEach(() => {
  useFakeTimers({ toFake: ['Date'], now });
});

test.each([
  ['sales', 'xbox-sales'],
  ['latest', 'latest'],
  ['hot', 'hot']
])('should read the %s list at an address ending in a slash too', (view, path) => {
  setPage(`@ta-x-test-views/xbox-store/${view}.html`, `${site}/products/${path}`);
  const listed = findBuyRows(document).length;

  setPage(`@ta-x-test-views/xbox-store/${view}.html`, `${site}/products/${path}/`);

  expect(listed).toBeGreaterThan(0);
  expect(findBuyRows(document)).toHaveLength(listed);
});

test.each([
  ['the sales list', '@ta-x-test-views/xbox-store/sales.html', '/products/xbox-sales'],
  ['the latest products', '@ta-x-test-views/xbox-store/latest.html', '/products/latest'],
  ['the hot content', '@ta-x-test-views/xbox-store/hot.html', '/products/hot'],
  ['a price page', '@ta-x-test-views/game-price/on-sale.html', '/game/Rebel-Galaxy/price'],
  ['a sale article', '@ta-x-test-views/sale-article/xbox-countdown-sale-2026.html', '/news/xbox-countdown-sale-2026']
])('should read nothing to buy on %s with every region chosen', (_, path, address) => {
  const showOnePrice = () =>
    document.querySelectorAll<HTMLElement>(regionPrice).forEach((price) => {
      price.style.display = price.classList.contains('spnRegion_2') ? 'inline' : 'none';
    });
  setPage(path, `${site}${address}`);
  showOnePrice();
  expect(findBuyRows(document)).not.toEqual([]);

  setPage(path, `${site}${address}`, '0');
  showOnePrice();
  expect(findBuyRows(document)).toEqual([]);
});

describe('the sales list', () => {
  beforeEach(() => setPage('@ta-x-test-views/xbox-store/sales.html', `${site}/products/xbox-sales`));

  test('should read everything a game shows, with nothing left to look up', () => {
    const row = findBuyRows(document)[1];

    expect(row.buyLink).toBe(document.querySelectorAll('a.price')[1]);
    expect(row.seed).toEqual({
      item: {
        storeId: 'BPZT3CQCCWKG',
        name: 'Devil May Cry 4 Special Edition',
        url: `${site}/products/715/Devil-May-Cry-4-Special-Edition`,
        storeUrl: 'https://www.xbox.com/en-gb/games/store/Devil-May-Cry-4-Special-Edition/BPZT3CQCCWKG',
        image: `${site}/contentimages/394642.jpg`,
        price: '£5.99',
        oldPrice: '£19.99',
        discount: 70,
        saleEnds: now + 10 * day,
        saleEndsExact: false,
        checkedAt: now,
        stats: {
          taScore: 5987,
          achievements: 42,
          achievementsUrl: `${site}/game/Devil-May-Cry-4-Special-Edition/achievements`,
          baseGameOnly: true,
          completionTime: '60-80 hrs',
          rating: '4.2'
        },
        includedGames: []
      },
      lookup: null
    });
  });

  test("should take one game sold with its DLC as that game, whose TA score already includes the DLC's", () => {
    expect(item('Devil May Cry 5 + Vergil')).toMatchObject({
      stats: { taScore: 8996, achievements: 48, baseGameOnly: true, completionTime: '60-80 hrs', rating: null },
      includedGames: []
    });
  });

  test('should list the games of a product of several', () => {
    const { stats, includedGames } = item('Devil May Cry HD Collection & 4SE Bundle');

    expect(stats).toBeNull();
    expect(includedGames).toEqual([
      {
        name: 'Devil May Cry 4 Special Edition',
        url: `${site}/game/Devil-May-Cry-4-Special-Edition`,
        image: expect.stringContaining(`${site}/imagestore/`),
        taScore: 5987,
        achievements: 42,
        achievementsUrl: `${site}/game/Devil-May-Cry-4-Special-Edition/achievements`,
        baseGameOnly: true,
        completionTime: '60-80 hrs',
        rating: null
      },
      expect.objectContaining({ name: 'Devil May Cry HD Collection', achievements: 99, completionTime: '80-100 hrs' })
    ]);
  });

  test('should give no figures for an item that shows none', () => {
    expect(item('[DMC5] - Devil May Cry 5 Deluxe Upgrade')).toMatchObject({ stats: null, includedGames: [] });
  });

  test('should skip a row without a price, or without a store id', () => {
    find('a.price span').textContent = '';
    document.querySelectorAll('a.price')[1].setAttribute('href', '/ext?u=https%3A%2F%2Fwww.xbox.com%2Fgames');

    expect(findBuyRows(document).map(({ seed }) => seed.item.storeId)).toEqual([
      '9PC1D0103GFF',
      '9P4TCKR37TLZ',
      'BT259H6M8L07'
    ]);
  });
});

describe('Latest', () => {
  beforeEach(() => setPage('@ta-x-test-views/xbox-store/latest.html', `${site}/products/latest`));

  test("should read its rows without a sale's end, looked up on their pages", () => {
    const rows = findBuyRows(document);

    expect(rows).toHaveLength(2);
    expect(rows[0].seed).toMatchObject({
      item: {
        name: 'Blightstone',
        price: '£16.74',
        oldPrice: null,
        discount: null,
        saleEnds: null,
        stats: { taScore: 1000, achievements: 46, completionTime: null, rating: null }
      },
      lookup: { kind: 'page', url: `${site}/products/157711/Blightstone` }
    });
    expect(rows[1].seed.item.includedGames.map(({ name }) => name)).toEqual(['Zen Wash', 'Roots']);
  });

  test('should work out the discount from an old price', () => {
    find('a.price div').insertAdjacentHTML('beforeend', '<span class="old">£33.48</span>');

    expect(item('Blightstone')).toMatchObject({ price: '£16.74', oldPrice: '£33.48', discount: 50 });
  });
});

describe('Hot', () => {
  test("should read a sale's price and old price apart, and an app page's game", () => {
    setPage('@ta-x-test-views/xbox-store/hot.html', `${site}/products/hot`);
    const buyLink = find<HTMLAnchorElement>('.price a');
    buyLink.innerHTML = '£17.49<small>34.99</small>';
    buyLink.setAttribute('href', `/ext?u=${encodeURIComponent('https://apps.microsoft.com/detail/9N87RTWZDTJ1')}`);

    expect(findBuyRows(document)[0].seed.item).toMatchObject({
      storeId: '9N87RTWZDTJ1',
      price: '£17.49',
      oldPrice: '£34.99',
      discount: 50
    });
  });

  test("should read its items, looked up on their games' price pages", () => {
    setPage('@ta-x-test-views/xbox-store/hot.html', `${site}/products/hot`);

    const rows = findBuyRows(document);

    expect(rows).toHaveLength(2);
    expect(rows[0].seed).toMatchObject({
      item: {
        storeId: 'BZP3R43F8DNH',
        name: 'LEGO® The Incredibles',
        url: `${site}/game/LEGO-The-Incredibles/price`,
        price: '£49.99',
        stats: null
      },
      lookup: { kind: 'page', url: `${site}/game/LEGO-The-Incredibles/price` }
    });
  });
});

describe('a sale article', () => {
  const url = `${site}/news/xbox-countdown-sale-2026-bundles`;

  test("should read the chosen region's price, and search for the edition its address names", () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);

    expect(findBuyRows(document)[0].seed).toEqual({
      item: {
        storeId: '9NPF9F0DCVKS',
        name: '007 First Light',
        url: `${site}/game/007-First-Light/achievements`,
        storeUrl: 'https://www.xbox.com/games/store/007-First-Light--Standard-Edition/9NPF9F0DCVKS',
        image: null,
        price: '£29.99',
        oldPrice: null,
        discount: 50,
        saleEnds: null,
        saleEndsExact: false,
        checkedAt: now,
        stats: null,
        includedGames: []
      },
      lookup: { kind: 'sales-search', terms: ['Light - Standard Edition', '007 First Light'] },
      datedPrice: true
    });
  });

  test('should work out what to search for only when a lookup asks', () => {
    const searchTerms = vi.spyOn(lookupTerms, 'searchTerms');
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);

    const { lookup } = findBuyRows(document)[0].seed;
    expect(searchTerms).not.toHaveBeenCalled();

    expect(lookup).toHaveProperty('terms', ['Light - Standard Edition', '007 First Light']);
    expect(searchTerms).toHaveBeenCalled();
  });

  test('should give no rows while every region is shown', () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);
    document.querySelectorAll<HTMLElement>('[class*="spnRegion_"]').forEach((region) => {
      region.style.display = 'inline';
    });

    expect(findBuyRows(document)).toEqual([]);
  });

  test("should give no rows until the site has shown the chosen region's prices", () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);
    // As the site sends the page: the United States' prices showing, unstyled, and the rest hidden
    const regions = [...document.querySelectorAll<HTMLElement>(regionPrice)];
    regions.forEach((region) => {
      if (region.classList.contains('spnRegion_1')) {
        region.removeAttribute('style');
      } else {
        region.style.display = 'none';
      }
    });

    expect(findBuyRows(document)).toEqual([]);

    regions.forEach((region) => {
      region.style.display = region.classList.contains('spnRegion_2') ? 'inline' : 'none';
    });

    expect(findBuyRows(document)[0].seed.item.price).toMatch(/^£/);
  });

  test('should look a bundle up on its own page, not as the first game in it', () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);

    const bundle = findBuyRows(document).find(({ seed }) => seed.item.name === '#CouchClash Bundle');

    expect(bundle?.seed).toMatchObject({
      item: { price: '£5.99', discount: 60, url: `${site}/products/91157/CouchClash-Bundle` },
      lookup: { kind: 'page', url: `${site}/products/91157/CouchClash-Bundle` }
    });
  });

  test('should read a Windows game sold on an app page, searched for by the name in the article', () => {
    const address = 'https://apps.microsoft.com/detail/9ND0CG3LM22K';
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026.html', url);
    sellAt(find('a[href*="9ND0CG3LM22K"]'), address);

    expect(findBuyRows(document).at(-1)?.seed).toMatchObject({
      item: { storeId: '9ND0CG3LM22K', storeUrl: address, price: '£6.99' },
      lookup: { kind: 'sales-search', terms: ['A Plague Tale: Innocence', 'A Plague Tale Innocence Windows'] }
    });
  });

  test("should read a Windows game sold at the Microsoft Store's older address, with a region in it or none", () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);
    const address = findBuyRows(document).at(-1)?.seed.item.storeUrl ?? '';
    const inRegion = address.replace('.com/p/', '.com/en-gb/p/');

    expect(address).toMatch(/^https:\/\/www\.microsoft\.com\/p\/Call-of-Duty-Black-Ops-III-.*\/9P5QVB59F\w+$/);

    sellAt(find('a[href*="www.microsoft.com"]'), inRegion);

    expect(findBuyRows(document).at(-1)?.seed.item).toMatchObject({
      name: 'Call of Duty®: Black Ops III - Zombies Chronicles Edition (Windows)',
      storeUrl: inRegion
    });
  });

  test('should read every row when a store address has a stray % in its name', () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);
    const ids = findBuyRows(document).map(({ seed }) => seed.item.storeId);
    sellAt(
      find('a[href*="9NPF9F0DCVKS"]'),
      'https://www.xbox.com/games/store/007-First-Light-100%-Edition/9NPF9F0DCVKS'
    );

    const rows = findBuyRows(document);

    expect(rows.map(({ seed }) => seed.item.storeId)).toEqual(ids);
    expect(rows[0].seed.lookup).toHaveProperty('terms', ['007 First Light', '007 First']);
  });

  test('should skip hardware, sold on another site', () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', url);
    const listed = findBuyRows(document);
    sellAt(listed[0].buyLink, 'https://www.microsoft.com/en-gb/d/pad/8XN59K2ZWGQ9');

    expect(findBuyRows(document).map(({ seed }) => seed.item.storeId)).toEqual(
      listed.slice(1).map(({ seed }) => seed.item.storeId)
    );
  });
});

describe('a price or product page', () => {
  const priceUrl = `${site}/game/Devil-May-Cry-5/price`;

  test('should read the product it sells, its DLC and title updates added in', () => {
    setPage('@ta-x-test-views/xbox-store/price-page.html', `${priceUrl}?a=1`);

    const [{ buyLink, seed }] = findBuyRows(document);

    expect(buyLink).toBe(find('a.price'));
    expect(seed).toEqual({
      item: {
        storeId: '9PC1D0103GFF',
        name: 'Devil May Cry 5 + Vergil',
        url: priceUrl,
        storeUrl: 'https://www.xbox.com/games/store/Devil-May-Cry-5--Vergil/9PC1D0103GFF',
        image: `${site}/imagestore/0007167500/7167528.jpg`,
        price: '£6.24',
        oldPrice: '£24.99',
        discount: 75,
        saleEnds: Date.UTC(2027, 0, 7, 9, 59, 59),
        saleEndsExact: true,
        checkedAt: now,
        stats: {
          taScore: 8996,
          achievements: 55,
          achievementsUrl: `${site}/game/Devil-May-Cry-5/achievements`,
          baseGameOnly: false,
          completionTime: '60-80 hrs',
          rating: '4.8'
        },
        includedGames: []
      },
      lookup: null
    });
  });

  test.each([
    { region: '11', price: 'R$33.91', oldPrice: 'R$135.66' },
    // Not one it has a price for: the page shows its first
    { region: '99', price: '$7.49', oldPrice: '$29.99' }
  ])('should read the price for region $region', ({ region, price, oldPrice }) => {
    setPage('@ta-x-test-views/xbox-store/price-page.html', priceUrl, region);

    expect(findBuyRows(document)[0].seed.item).toMatchObject({ price, oldPrice, discount: 75 });
  });

  test("should read the sale's end as UTC, whatever the computer's time zone", () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // Not vi.stubEnv, which leaves the new zone in place for later tests
    onTestFinished(() => {
      process.env.TZ = zone;
    });
    process.env.TZ = 'America/New_York';
    setPage('@ta-x-test-views/xbox-store/price-page.html', priceUrl);

    expect(new Date().getTimezoneOffset()).toBe(300);
    expect(findBuyRows(document)[0].seed.item.saleEnds).toBe(Date.UTC(2027, 0, 7, 9, 59, 59));
  });

  test('should read the normal price once the sale has ended', () => {
    vi.setSystemTime(Date.UTC(2027, 0, 7, 10));
    setPage('@ta-x-test-views/xbox-store/price-page.html', priceUrl);

    expect(findBuyRows(document)[0].seed.item).toMatchObject({
      price: '£24.99',
      oldPrice: null,
      discount: null,
      saleEnds: null,
      saleEndsExact: false
    });
  });

  describe('its picture', () => {
    const image = (): string | null => findBuyRows(document)[0].seed.item.image;

    beforeEach(() => setPage('@ta-x-test-views/xbox-store/price-page.html', priceUrl));

    test('should be its large one when its included achievements have none', () => {
      find('section.games img').remove();

      expect(image()).toBe(`${site}/contentimages/673534.jpg`);
    });

    test('should pass over the empty image a trailer starts with', () => {
      find('section.games img').remove();
      find('section.media').insertAdjacentHTML('afterbegin', '<div class="i"><a><img src=""></a></div>');

      expect(image()).toBe(`${site}/contentimages/673534.jpg`);
    });

    test('should be the large one for a product of several games, with the small ones beside its games', () => {
      setPage('@ta-x-test-views/xbox-store/bundle-page.html', `${site}/products/157430/Cozy-Simulators-Collection`);
      const { image: own, includedGames } = findBuyRows(document)[0].seed.item;

      expect(own).toMatch(/^https:/);
      expect(own).not.toContain('/imagestore/');
      expect(includedGames.map((game) => game.image)).toEqual(
        includedGames.map(() => expect.stringContaining(`${site}/imagestore/`))
      );
    });
  });

  test("should list a product's games, each with its own title updates", () => {
    setPage('@ta-x-test-views/xbox-store/bundle-page.html', `${site}/products/157430/Cozy-Simulators-Collection`);

    const { price, oldPrice, stats, includedGames } = findBuyRows(document)[0].seed.item;

    expect({ price, oldPrice, stats }).toEqual({ price: '£12.49', oldPrice: null, stats: null });
    expect(includedGames.map(({ name, taScore, achievements }) => [name, taScore, achievements])).toEqual([
      ['Roots', 2085, 25],
      ['Roots (Windows)', 2067, 25],
      ['Roots (Xbox One)', 2092, 25]
    ]);
    expect(includedGames[1].completionTime).toBe('0.5-1 hr');
  });

  test("should read an add-on's figures as its DLC's", () => {
    setPage('@ta-x-test-views/xbox-store/add-on-page.html', `${site}/products/50303/DMC5--Playable-Character-Vergil`);

    expect(findBuyRows(document)[0].seed.item).toMatchObject({
      price: '£2.99',
      stats: {
        taScore: 392,
        achievements: 4,
        achievementsUrl: `${site}/game/Devil-May-Cry-5/dlc/Playable-Character-Vergil`,
        rating: '4.6'
      }
    });
  });

  test("should give no row when it isn't sold", () => {
    setPage('@ta-x-test-views/xbox-store/price-page.html', priceUrl);
    find('a.price').setAttribute('data-prices-full', '{}');

    expect(findBuyRows(document)).toEqual([]);
  });
});

describe('the boxes beside a page', () => {
  const hotBoxPage = '@ta-x-test-views/xbox-sales/sale-list-with-hot-content.html';
  const boxed = (): ReturnType<typeof findBuyRows> =>
    findBuyRows(document).filter(({ buyLink }) => buyLink.closest('.hot-content'));

  test("should read Hot Content's items, after the page's own", () => {
    setPage(hotBoxPage, `${site}/products/xbox-sales`);

    const rows = findBuyRows(document);

    expect(rows.slice(4)).toEqual(boxed());
    // Each the box has a price for in this region
    expect(boxed().map(({ seed }) => [seed.item.name, seed.item.price])).toEqual([
      ['LEGO® The Incredibles', '£49.99'],
      ['Tracks - The Train Set Game', '£3.99'],
      ['Grim Idle (Xbox One)', 'Free'],
      ['Grim Idle', 'Free'],
      ['Manhunt', '£7.19'],
      ['Ghost Keeper', '£12.49'],
      ['House Flipper', '£17.99'],
      ['Anomaly Warzone Earth', '£0.67']
    ]);
    expect(boxed()[1].seed).toMatchObject({
      item: { storeId: '9PCTJNL0GDS9', price: '£3.99', oldPrice: '£19.99', discount: 80 },
      lookup: { kind: 'page', url: `${site}/game/Tracks-The-Train-Set-Game/price` }
    });
  });

  test("should give a product that's also in the page's own list the details it has there", () => {
    setPage(hotBoxPage, `${site}/products/xbox-sales`);
    const own = findBuyRows(document)[1];
    sellAt(boxed()[0].buyLink, own.seed.item.storeUrl);

    expect(boxed()[0].buyLink.textContent).toBe('£49.99');
    expect(boxed()[0].seed).toEqual(own.seed);
  });

  test("should keep a box's own price beside an article, whose prices may be long out of date", () => {
    setPage('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', `${site}/news/xbox-countdown-sale`);
    const [article] = findBuyRows(document);
    document.body.append(find('.hot-content', readFixtureDocument(hotBoxPage)));
    sellAt(boxed()[0].buyLink, article.seed.item.storeUrl);

    expect(article.seed.datedPrice).toBe(true);
    expect(boxed()[0].seed.item).toMatchObject({
      storeId: article.seed.item.storeId,
      name: 'LEGO® The Incredibles',
      price: '£49.99'
    });
  });

  test("should read a game's Purchase Options", () => {
    setPage(
      '@ta-x-test-views/game-achievements/tunic-purchase-options.html',
      `${site}/game/TUNIC/achievements?gamerid=1`
    );

    const [{ buyLink, seed }, ...others] = findBuyRows(document);

    expect(others).toEqual([]);
    expect(buyLink.textContent.trim()).toBe('Buy');
    expect(seed).toMatchObject({
      item: {
        storeId: '9NLRT31Z4RWM',
        name: 'TUNIC',
        image: `${site}/images/placeholder/thumb-ta-fill.svg`,
        price: '£24.99',
        oldPrice: null,
        discount: null
      },
      lookup: { kind: 'page', url: `${site}/products/57682/TUNIC` }
    });
  });

  test('should read each edition Purchase Options have a price for, with its discount', () => {
    setPage(
      '@ta-x-test-views/game-achievements/age-of-empires-2-side-column.html',
      `${site}/game/Age-of-Empires-II-Definitive-Edition/achievements`
    );
    // The capture leaves out the store addresses the buy links hold
    const ids = ['9N42SSSX2MTG', '9PB3D6WMP0Q8', '9PCW2TJD8PZW'];
    const buyLinks = document.querySelectorAll('.content-options .view-button');
    buyLinks.forEach((buyLink, index) => sellAt(buyLink, `https://www.xbox.com/en-gb/games/store/x/${ids[index]}`));
    // As the site shows an edition not sold in the region
    const unsold = find('.price', buyLinks[1].closest('.button-holder')?.parentElement ?? undefined);
    unsold.replaceWith(find('.hot-content .info', readFixtureDocument(hotBoxPage)));

    expect(
      findBuyRows(document).map(({ seed: { item } }) => [
        item.storeId,
        item.name,
        item.price,
        item.oldPrice,
        item.discount
      ])
    ).toEqual([
      ['9N42SSSX2MTG', 'Age of Empires II: Definitive Edition', '£17.41', '£25.99', 33],
      ['9PCW2TJD8PZW', 'Age of Empires: Definitive Collection', '£39.99', null, null]
    ]);
  });
});

test('should find nothing on any other page', () => {
  document.body.innerHTML = readFixture('@ta-x-test-views/xbox-store/sales.html');
  window.location.href = `${site}/games.aspx`;

  expect(findBuyRows(document)).toEqual([]);
});
