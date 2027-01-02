import * as taxFetch from '@ta-x-fetch';
import * as page from '@ta-x-page';
import { settings } from '@ta-x-storage';
import {
  changeSettingLive,
  emptyMemoizedFetches,
  find,
  readFixture,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  tick
} from '@ta-x-test';

import { labelWishlistItems } from './label-wishlist-items';

// What a list the site replaces needs, on the sales page's; what's labelled in a fixed list, and how, is the sale
// articles' spec (news/sales/highlight-wishlist-items)
describe('ui/wishlist labelWishlistItems', () => {
  const { highlightWishlistItems: highlight, highlightBundlesContainingWishlistItems: highlightContaining } =
    settings.products;
  const pill = '.ta-x-wishlist-pill';
  // The captured wishlist, with one of its items (Rebel Galaxy) and one of its bundles swapped for two on the sales page
  const wishlist = readFixture('@ta-x-test-views/gamer-wishlist/on-sale.html')
    .replaceAll(/C3MVXTCDKT77/gi, 'BZJH18QJVDVW')
    .replaceAll(/9PL329PMRF57/gi, '9NKZZ3MKBRK0');

  const run = async (replacedList?: string): Promise<void> => {
    onTestFinished(
      labelWishlistItems({
        highlight,
        highlightContaining,
        rows: '#oContentList tr',
        name: '.title-details a',
        replacedList
      })
    );
    await tick();
    await tick();
  };

  // As the site does it: emptied, then filled with its answer
  const replaceList = async (): Promise<void> => {
    const content = find('#oContentListContent');
    const answer = required(
      readFixtureDocument('@ta-x-test-views/xbox-sales/sale-list.html').querySelector('#oContentListContent')
    ).innerHTML;
    content.innerHTML = '';
    content.innerHTML = answer;
    await tick();
  };

  const labelled = (): string[] =>
    [...document.querySelectorAll(pill)].map((label) => required(label.parentElement).textContent.trim());

  beforeEach(() => {
    emptyMemoizedFetches();
    setHtml('@ta-x-test-views/xbox-sales/sale-list.html', {
      url: 'https://www.trueachievements.com/products/xbox-sales'
    });
    // The page is captured signed out: the signed-in header's gamer link is another live capture's
    const nav = required(readFixtureDocument('@ta-x-test-views/sale-article/owned-picks.html').querySelector('nav'));
    document.body.prepend(document.importNode(nav, true));
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('GamerID=0');
    setSettings({
      'products.highlightWishlistItems': true,
      'products.highlightBundlesContainingWishlistItems': true
    });
  });

  test('should label each new list the site puts in, once, without asking for the wishlist again', async () => {
    const fetchSpy = vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));
    await run('#oContentList .listview');
    expect(labelled()).toEqual(['#IDARB', '#CouchClash Bundle']);

    await replaceList();
    expect(labelled()).toEqual(['#IDARB', '#CouchClash Bundle']);

    await replaceList();
    expect(labelled()).toEqual(['#IDARB', '#CouchClash Bundle']);
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  test("should add all of a list's labels from one root", async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));
    const makeRoot = vi.spyOn(page, 'partsRoot');

    await run('#oContentList .listview');

    expect(labelled()).toHaveLength(2);
    expect(makeRoot).toHaveBeenCalledOnce();
  });

  test('should label a new list as the bundles setting then stands', async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));
    await run('#oContentList .listview');

    await changeSettingLive(highlightContaining, false);
    await tick();
    await replaceList();

    expect(labelled()).toEqual(['#IDARB']);
  });

  test('should leave a new list alone once turned off', async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(wishlist));
    await run('#oContentList .listview');

    await changeSettingLive(highlight, false);
    await tick();
    expect(labelled()).toEqual([]);

    await replaceList();
    expect(labelled()).toEqual([]);
  });
});
