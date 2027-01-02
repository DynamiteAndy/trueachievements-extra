import * as taxFetch from '@ta-x-fetch';
import { settings } from '@ta-x-storage';
import {
  emptyMemoizedFetches,
  expectAppliesLive,
  find,
  readFixture,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  stillParsing,
  tick
} from '@ta-x-test';

import highlightWishlistItems from '.';

// How rows are matched and labelled afresh is labelWishlistItems' own spec (ui/wishlist)
describe('products/highlight-wishlist-items', () => {
  const pill = '.ta-x-wishlist-pill';
  // The captured wishlist, with one of its items (Rebel Galaxy) and one of its bundles swapped for two on the sales page
  const wishlist = readFixture('@ta-x-test-views/gamer-wishlist/on-sale.html')
    .replaceAll(/C3MVXTCDKT77/gi, 'BZJH18QJVDVW')
    .replaceAll(/9PL329PMRF57/gi, '9NKZZ3MKBRK0');

  const run = async (): Promise<void> => {
    onTestFinished(await highlightWishlistItems());
    await tick();
    await tick();
  };

  const signedInNav = (): HTMLElement =>
    required(readFixtureDocument('@ta-x-test-views/sale-article/owned-picks.html').querySelector('nav'));

  // What each label comes after, with the label's class
  const labels = (): [string, string | undefined][] =>
    [...document.querySelectorAll(pill)].map((label) => [
      label.previousElementSibling?.textContent ?? '',
      [...label.classList].at(-1)
    ]);

  beforeEach(() => {
    emptyMemoizedFetches();
    setHtml('@ta-x-test-views/xbox-sales/sale-list.html', {
      url: 'https://www.trueachievements.com/products/xbox-sales'
    });
    // The page is captured signed out: the signed-in header's gamer link is another live capture's
    document.body.prepend(document.importNode(signedInNav(), true));
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('GamerID=0');
  });

  test.each([
    ['only the wishlisted game, after its badge', false, [['Game', 'ta-x-wishlist-pill-item']]],
    [
      'the bundle containing a wishlisted item too, after its name as it has no badge, with its setting on',
      true,
      [
        ['Game', 'ta-x-wishlist-pill-item'],
        ['#CouchClash Bundle', 'ta-x-wishlist-pill-containing']
      ]
    ]
  ])('should label %s', async (_, withBundles, expected) => {
    setSettings({
      'products.highlightWishlistItems': true,
      'products.highlightBundlesContainingWishlistItems': withBundles
    });
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));

    await run();

    expect(labels()).toEqual(expected);
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
      'https://www.trueachievements.com/gamer/Gamertag/wishlist?sale=1',
      {}
    );
  });

  test("should label Hot's cards from the whole wishlist, not only what's on sale", async () => {
    setHtml('@ta-x-test-views/xbox-store/hot.html', { url: 'https://www.trueachievements.com/products/hot' });
    document.body.prepend(document.importNode(signedInNav(), true));
    setSettings({ 'products.highlightWishlistItems': true });
    const fetchSpy = vi
      .spyOn(taxFetch, 'fetchOk')
      .mockImplementation(async () => new Response(wishlist.replaceAll('BZJH18QJVDVW', 'BZP3R43F8DNH')));

    await run();

    expect(labels()).toEqual([['Game', 'ta-x-wishlist-pill-item']]);
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith('https://www.trueachievements.com/gamer/Gamertag/wishlist', {});
  });

  test('should look the whole wishlist up on Latest', async () => {
    setHtml('@ta-x-test-views/xbox-sales/sale-list.html', { url: 'https://www.trueachievements.com/products/latest' });
    document.body.prepend(document.importNode(signedInNav(), true));
    setSettings({ 'products.highlightWishlistItems': true });
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));

    await run();

    expect(labels()).toEqual([['Game', 'ta-x-wishlist-pill-item']]);
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith('https://www.trueachievements.com/gamer/Gamertag/wishlist', {});
  });

  test('should label after the badge again in a list the site puts in', async () => {
    setSettings({ 'products.highlightWishlistItems': true });
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));
    const content = find('#oContentListContent');
    const answer = content.innerHTML;
    await run();

    content.innerHTML = answer;
    await tick();

    expect(labels()).toEqual([['Game', 'ta-x-wishlist-pill-item']]);
  });

  // Each area has its own pair of settings
  test("should do nothing with only the sale articles' settings on", async () => {
    setSettings({
      'news.sales.highlightWishlistItems': true,
      'news.sales.highlightBundlesContainingWishlistItems': true
    });
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));

    await run();

    expect(labels()).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('should do nothing when no gamer is signed in', async () => {
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('');
    find('nav').remove();
    setSettings({ 'products.highlightWishlistItems': true });
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));

    await run();

    expect(labels()).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('should wait for the page to be parsed', async () => {
    const finishParsing = stillParsing();
    setSettings({ 'products.highlightWishlistItems': true });
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));

    const running = run();
    await tick();
    await tick();
    expect(labels()).toEqual([]);

    finishParsing();
    await running;
    expect(labels()).toEqual([['Game', 'ta-x-wishlist-pill-item']]);
  });

  test('should apply live, off giving the rows back exactly', async () => {
    setSettings({ 'products.highlightWishlistItems': false });
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));
    await run();

    await expectAppliesLive(settings.products.highlightWishlistItems);
  });
});
