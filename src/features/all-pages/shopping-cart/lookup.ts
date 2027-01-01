import { memoizedFetches, parsePage } from '@ta-x-fetch';
import { fromNow } from '@ta-x-lib';
import { siteUrl } from '@ta-x-site';

import { type Ask, gapPassed, inTurn } from './lookup-queue';
import { siteRegion } from './product-fields';
import { readProductList } from './product-list';
import { pagePriceLink, readProductPage } from './product-page';

import type { CartItem, CartLookup } from './types';

// Reading a product's details from the site: from its own page, or a search of the sales list. What was read is kept
// for an hour (the products alone, not the page), so another edition of a game searched for costs nothing

export const salesListPath = '/products/xbox-sales';

// How the sales list's own script asks for its list (AJAXList.FilterList): the list's name, then its filters
const searchUrl = (term: string): string => {
  const filters = {
    // The site's own stand-in for "&", which would end the term
    txtSearchString: term.replaceAll('&', '*amp*').replaceAll('|', ' '),
    sddContentRecordRegionID: siteRegion(),
    chkIncludeGames: 'True',
    chkIncludeAddOns: 'True',
    chkIncludeConsumables: 'True',
    chkIncludeBundles: 'True',
    oContentList_Order: 'TitleName',
    oContentList_Page: '1',
    oContentList_ItemsPerPage: '30',
    oContentList_ShowAll: 'False',
    txtGamerID: '0',
    txtContentScanID: 'False',
    txtSaleContentScanID: '0',
    txtSalePage: 'True',
    txtMyWishListOnly: 'False'
  };
  const params = Object.entries(filters).map(([name, value]) => `&${name}=${value}`);

  return `${salesListPath}?executeformfunction&function=AjaxList&params=${encodeURIComponent(`oContentList|${params.join('')}`)}`;
};

// One thing to ask the site, and how to read the products from its answer
interface Question {
  // What the products are kept under: prices differ by region, which may change while this waits its turn
  key: () => string;
  ask: (ask: Ask) => Promise<CartItem[]>;
}

const pageQuestion = (url: string): Question => ({
  key: () => `${url}#cart-${siteRegion()}`,
  ask: (ask) =>
    ask(new URL(url).pathname, {}, (body) => {
      const page = parsePage(body);

      if (!pagePriceLink(page)) {
        throw new Error(`${url} has no price on it`);
      }

      const item = readProductPage(page, url);
      return item ? [item] : [];
    })
});

const searchQuestion = (term: string): Question => ({
  key: () => `${siteUrl}${salesListPath}#cart-${siteRegion()}-${term.toLowerCase()}`,
  ask: (ask) =>
    ask(searchUrl(term), { method: 'POST' }, (body) => {
      const answer = parsePage(body);

      // "Sorry there are no matching titles" comes in a panel in the list's place
      if (!answer.querySelector('.content-list, .warningspanel')) {
        throw new Error('The sales list gave no list');
      }

      return readProductList(answer).map(({ item }) => item);
    })
});

// The cache only saves requests, so one that can't be read or written is done without, and so is an answer in it that
// can't be made out
const kept = async (key: string): Promise<CartItem[] | null> => {
  try {
    const products = await memoizedFetches.get(key);

    return products === null ? null : (JSON.parse(products) as CartItem[]);
  } catch {
    return null;
  }
};
const keep = (key: string, products: CartItem[]): Promise<void> =>
  memoizedFetches.set(key, JSON.stringify(products), fromNow({ value: 1, period: 'hours' })).catch(() => undefined);

export interface LookupOptions {
  // For a refresh: asks the site even when its last answer is kept
  fresh?: boolean;
  // Asked just before a request is made, however long it waited its turn
  stillWanted?: () => boolean;
}

// Null when it was no longer wanted by the time its turn came
const answer = async (
  question: Question,
  { fresh = false, stillWanted = () => true }: LookupOptions
): Promise<CartItem[] | null> => {
  const already = async (): Promise<CartItem[] | null> => (fresh ? null : kept(question.key()));

  return (
    (await already()) ??
    inTurn(async (ask) => {
      if (!stillWanted()) {
        return null;
      }

      // Kept by whatever was asked before it, in this tab or another
      const products = await already();
      if (products) {
        return products;
      }

      await gapPassed();
      if (!stillWanted()) {
        return null;
      }

      const key = question.key();
      const asked = await question.ask(ask);

      // With the region changed meanwhile, the prices may be either one's
      if (question.key() === key) {
        await keep(key, asked);
      }

      return asked;
    })
  );
};

// Every product the lookup came across, or null when it was no longer wanted. A search asks for its second term only
// when the first didn't find the item, by its store id alone, as other products have much the same name
export const lookUp = async (
  lookup: CartLookup,
  storeId: string,
  options: LookupOptions = {}
): Promise<CartItem[] | null> => {
  if (lookup.kind === 'page') {
    return answer(pageQuestion(lookup.url), options);
  }

  const found: CartItem[] = [];

  for (const term of lookup.terms) {
    // One after the other: the second is only asked for when the first misses
    // oxlint-disable-next-line no-await-in-loop
    const products = await answer(searchQuestion(term), options);

    if (products === null) {
      return null;
    }

    found.push(...products);
    if (products.some((product) => product.storeId === storeId)) {
      break;
    }
  }

  return found;
};
