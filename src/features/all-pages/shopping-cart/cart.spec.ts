import { memoizedFetches } from '@ta-x-fetch';
import { followChangesOnReturn } from '@ta-x-storage';
import { readFixture, required, setHtml, stubPageFetch, useFakeTimers } from '@ta-x-test';

import { findBuyRows } from './buy-rows';
import {
  addToCart,
  cartItems,
  clearCart,
  followCart,
  inCart,
  lookupState,
  refreshItem,
  refreshStateOf,
  reloadCart,
  removeFromCart,
  updateSeen
} from './cart';
import { lastRequestKey, stoppedKey } from './lookup-queue';

import type { BuyRow, CartItem, CartSeed } from './types';

const site = 'https://www.trueachievements.com';
const now = Date.UTC(2026, 11, 28, 12);
const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;

const search = readFixture('@ta-x-test-views/xbox-store/sales-search.html');
const noMatch = readFixture('@ta-x-test-views/xbox-store/sales-search-none.html');
const pricePage = readFixture('@ta-x-test-views/xbox-store/price-page.html');

const vergil = '9PC1D0103GFF';
const deluxe = '9P4TCKR37TLZ';
const other = '9NPF9F0DCVKS';

const seedOf = (storeId: string, seed: { item?: Partial<CartItem>; lookup?: CartSeed['lookup'] } = {}): CartSeed => ({
  item: {
    storeId,
    name: `Item ${storeId}`,
    url: `${site}/game/Devil-May-Cry-5/achievements`,
    storeUrl: `https://www.xbox.com/games/store/Item/${storeId}`,
    image: null,
    price: '£6.24',
    oldPrice: null,
    discount: 75,
    saleEnds: null,
    saleEndsExact: false,
    checkedAt: Date.now(),
    stats: null,
    includedGames: [],
    ...seed.item
  },
  lookup: seed.lookup === undefined ? { kind: 'sales-search', terms: ['Devil May Cry 5', 'Devil May'] } : seed.lookup
});
const priceUrl = `${site}/game/Devil-May-Cry-5/price`;
const onPage = { lookup: { kind: 'page', url: priceUrl } } as const;

const inBasket = (storeId: string): CartItem => required(cartItems.value.find((item) => item.storeId === storeId));

const wait = (ms = 0): Promise<unknown> => vi.advanceTimersByTimeAsync(ms);

// Answers each request in turn, the last answer again after that
const answering = (...answers: (string | number)[]) => {
  let next = 0;

  return stubPageFetch(async (..._request: Parameters<typeof fetch>) => {
    const answer = answers[Math.min(next++, answers.length - 1)];
    return typeof answer === 'number' ? new Response('', { status: answer }) : new Response(answer);
  });
};

const filtersOf = (request: ReturnType<typeof answering>, call = 0): string =>
  new URL(request.mock.calls[call][0] as string, site).searchParams.get('params') ?? '';
const askedFor = (request: ReturnType<typeof answering>, call = 0): string | null =>
  /&txtSearchString=([^&]*)/.exec(filtersOf(request, call))?.[1] ?? null;

const setRegion = (region: string): void => {
  vi.spyOn(document, 'cookie', 'get').mockReturnValue(`ContentRecordRegionID=${region}`);
};

beforeEach(() => {
  useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now });
  setRegion('2');

  // Stands in for IndexedDB, whose own timers the fake ones would hold up
  const kept = new Map<string, { value: string; expiresAt: number }>();
  vi.spyOn(memoizedFetches, 'get').mockImplementation(async (key) => {
    const entry = kept.get(key);
    return entry && entry.expiresAt > Date.now() ? entry.value : null;
  });
  vi.spyOn(memoizedFetches, 'set').mockImplementation(async (key, value, expiresAt) => {
    kept.set(key, { value, expiresAt: Number(expiresAt) });
  });

  onTestFinished(followCart());
});

test('should keep the basket but check no prices with every region chosen', async () => {
  const request = answering(pricePage);
  addToCart(seedOf(vergil, { lookup: null, item: { url: priceUrl } }));
  await wait(2 * minute);
  expect(refreshStateOf(vergil)).toBe('ready');

  setRegion('0');
  expect(refreshStateOf(vergil)).toBe('none');
  refreshItem(vergil);
  await wait(minute);

  expect(request).not.toHaveBeenCalled();
  expect(inCart(vergil)).toBe(true);
  removeFromCart(vergil);
  expect(inCart(vergil)).toBe(false);
});

test('should drop the price checks still to come once every region is chosen', async () => {
  const request = answering(noMatch, search);
  addToCart(seedOf(vergil));
  addToCart(seedOf(deluxe));
  await wait();
  expect(request).toHaveBeenCalledTimes(1);

  setRegion('0');
  // A button the page already had
  addToCart(seedOf(other));
  await wait(minute);

  expect(request).toHaveBeenCalledTimes(1);
  expect([vergil, deluxe, other].every(inCart)).toBe(true);
});

const keptKeys = (): string[] => vi.spyOn(memoizedFetches, 'set').mock.calls.map(([key]) => key.split('#')[1]);

test('should keep a search that waited its turn for the region it was made in', async () => {
  const request = answering(search);
  addToCart(seedOf(vergil));
  addToCart(seedOf(other, { lookup: { kind: 'sales-search', terms: ['Devil'] } }));
  await wait();

  setRegion('11');
  await wait(minute);

  expect(filtersOf(request, 1)).toContain('&sddContentRecordRegionID=11&');
  expect(keptKeys()).toEqual(['cart-2-devil may cry 5', 'cart-11-devil']);
});

test('should not keep an answer the region changed during', async () => {
  const request = stubPageFetch(async () => {
    setRegion('11');
    return new Response(search);
  });
  addToCart(seedOf(vergil));
  await wait(minute);

  expect(request).toHaveBeenCalledTimes(1);
  expect(lookupState(vergil)).toBe('idle');
  expect(keptKeys()).toEqual([]);
});

describe('the basket', () => {
  test('should be neither read nor followed as the script loads, before its setting is known to be on', async () => {
    const listen = vi.spyOn(window, 'addEventListener');
    const read = vi.spyOn(globalThis, 'GM_getValue');
    const save = vi.spyOn(globalThis, 'GM_setValue');
    const follow = vi.spyOn(globalThis, 'GM_addValueChangeListener');
    vi.resetModules();

    const page = { ...(await import('@ta-x-storage')), ...(await import('./cart')) };
    page.followChangesOnReturn();
    const added = listen.mock.calls as unknown as [string, EventListener][];
    onTestFinished(() => added.forEach(([type, listener]) => window.removeEventListener(type, listener)));
    expect(read.mock.calls.filter(([key]) => key === 'shoppingCart')).toEqual([]);

    window.dispatchEvent(new Event('pagehide'));
    addToCart(seedOf(vergil, { lookup: null }));
    read.mockClear();
    save.mockClear();
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));

    expect(page.cartItems.value).toEqual([]);
    expect(save).not.toHaveBeenCalled();
    expect(read.mock.calls.filter(([key]) => key === 'shoppingCart')).toEqual([]);
    expect(follow.mock.calls.filter(([key]) => key === 'shoppingCart')).toEqual([]);
  });

  test('should keep what is added until it is removed', () => {
    addToCart(seedOf(vergil, { lookup: null }));
    addToCart(seedOf(deluxe, { lookup: null }));
    addToCart(seedOf(vergil, { lookup: null }));

    vi.setSystemTime(now + 400 * 24 * hour);
    reloadCart();

    expect(cartItems.value.map(({ storeId }) => storeId)).toEqual([vergil, deluxe]);

    removeFromCart(vergil);
    expect([inCart(vergil), inCart(deluxe)]).toEqual([false, true]);

    clearCart();
    expect(cartItems.value).toEqual([]);
  });

  test("should follow another tab's changes, and add to them rather than undo them", () => {
    addToCart(seedOf(vergil, { lookup: null }));
    const withVergil = GM_getValue('shoppingCart', '');
    clearCart();

    GM_setValue('shoppingCart', withVergil);
    expect(inCart(vergil)).toBe(true);

    addToCart(seedOf(deluxe, { lookup: null }));
    expect(cartItems.value).toHaveLength(2);
  });

  test('should take up what another page added when Back returns to this one, and add to it', () => {
    const listen = vi.spyOn(window, 'addEventListener');
    followChangesOnReturn();
    const added = listen.mock.calls as unknown as [string, EventListener][];
    onTestFinished(() => added.forEach(([type, listener]) => window.removeEventListener(type, listener)));

    addToCart(seedOf(vergil, { lookup: null }));
    const asLeft = GM_getValue('shoppingCart', '');
    window.dispatchEvent(new Event('pagehide'));
    addToCart(seedOf(deluxe, { lookup: null }));
    // What GM_getValue still gives a page Back shows as it was left
    GM_setValue('shoppingCart', asLeft);
    expect(inCart(deluxe)).toBe(false);

    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(cartItems.value.map(({ storeId }) => storeId)).toEqual([vergil, deluxe]);

    addToCart(seedOf(other, { lookup: null }));
    expect(cartItems.value.map(({ storeId }) => storeId)).toEqual([vergil, deluxe, other]);
  });

  test('should take up what another page added on a page left with the setting off, before it is followed', async () => {
    const listen = vi.spyOn(window, 'addEventListener');
    vi.resetModules();
    const page = { ...(await import('@ta-x-storage')), ...(await import('./cart')) };
    page.followChangesOnReturn();
    const added = listen.mock.calls as unknown as [string, EventListener][];
    onTestFinished(() => added.forEach(([type, listener]) => window.removeEventListener(type, listener)));

    window.dispatchEvent(new Event('pagehide'));
    addToCart(seedOf(vergil, { lookup: null }));
    // What GM_getValue still gives a page Back shows as it was left
    GM_setValue('shoppingCart', '[]');
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));

    onTestFinished(page.followCart());
    page.addToCart(seedOf(deluxe, { lookup: null }));
    expect(page.cartItems.value.map(({ storeId }) => storeId)).toEqual([vergil, deluxe]);
  });

  test('should not be saved when Back returns to a page its setting was turned off on', () => {
    const listen = vi.spyOn(window, 'addEventListener');
    followChangesOnReturn();
    const added = listen.mock.calls as unknown as [string, EventListener][];
    onTestFinished(() => added.forEach(([type, listener]) => window.removeEventListener(type, listener)));

    const turnOff = followCart();
    addToCart(seedOf(vergil, { lookup: null }));
    turnOff();

    window.dispatchEvent(new Event('pagehide'));
    addToCart(seedOf(deluxe, { lookup: null }));
    const save = vi.spyOn(globalThis, 'GM_setValue');
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));

    expect(save).not.toHaveBeenCalled();
  });
});

describe('a lookup', () => {
  test('should save nothing, and ask for nothing more, once the cart is turned off', async () => {
    const turnOff = followCart();
    const request = answering(noMatch, search);
    addToCart(seedOf(vergil));
    addToCart(seedOf(deluxe));
    await wait();
    expect(request).toHaveBeenCalledTimes(1);
    const saved = GM_getValue('shoppingCart', '');

    turnOff();
    await wait(minute);

    expect(request).toHaveBeenCalledTimes(1);
    expect(GM_getValue('shoppingCart', '')).toBe(saved);
  });

  test('should not save an answer, or a failure, that comes after the cart is turned off', async () => {
    const turnOff = followCart();
    const answers: ((response: Response) => void)[] = [];
    stubPageFetch(() => new Promise<Response>((resolve) => answers.push(resolve)));
    addToCart(seedOf(vergil));
    await wait();
    const saved = GM_getValue('shoppingCart', '');

    turnOff();
    required(answers[0])(new Response(search));
    await wait();
    expect(GM_getValue('shoppingCart', '')).toBe(saved);

    const turnOffAgain = followCart();
    addToCart(seedOf(other, onPage));
    await wait(second);
    const savedAgain = GM_getValue('shoppingCart', '');

    turnOffAgain();
    required(answers[1])(new Response('', { status: 500 }));
    await wait();
    expect(GM_getValue('shoppingCart', '')).toBe(savedAgain);
  });

  test('should show the item at once, then fill it in from one search', async () => {
    const request = answering(search);

    addToCart(seedOf(vergil));
    expect(inBasket(vergil).oldPrice).toBeNull();
    expect(lookupState(vergil)).toBe('looking');

    await wait();

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][1]).toMatchObject({ method: 'POST' });
    expect(askedFor(request)).toBe('Devil May Cry 5');
    expect(filtersOf(request)).toContain('&sddContentRecordRegionID=2&');
    expect(lookupState(vergil)).toBe('idle');
    expect(inBasket(vergil)).toMatchObject({
      name: `Item ${vergil}`,
      url: `${site}/products/53604/Devil-May-Cry-5--Vergil`,
      price: '£6.24',
      oldPrice: '£24.99',
      saleEnds: now + 10 * 24 * hour,
      stats: { taScore: 8996 }
    });
  });

  test('should give up on a request that takes too long, which would hold up every tab', async () => {
    const request = answering(search);

    addToCart(seedOf(vergil));
    await wait();

    expect(request.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  test.each([
    { kind: 'search', answer: search, seed: {} },
    { kind: 'page', answer: pricePage, seed: onPage }
  ])('should ask again for a $kind kept for another region', async ({ answer, seed }) => {
    const request = answering(answer);
    addToCart(seedOf(vergil, seed));
    await wait();
    clearCart();

    setRegion('11');
    addToCart(seedOf(vergil, seed));
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(2);
  });

  test('should send "&" as the site does', async () => {
    const request = answering(noMatch);

    addToCart(seedOf(other, { lookup: { kind: 'sales-search', terms: ['Collection & 4SE & more'] } }));
    await wait();

    expect(askedFor(request)).toBe('Collection *amp* 4SE *amp* more');
  });

  test('should ask twice at most, a second apart, and keep what the row showed when neither finds its id', async () => {
    const request = answering(search);

    addToCart(seedOf(other));
    await wait();
    expect(request).toHaveBeenCalledTimes(1);

    await wait(second - 1);
    expect(request).toHaveBeenCalledTimes(1);

    await wait(1);
    expect(request).toHaveBeenCalledTimes(2);
    expect(askedFor(request, 1)).toBe('Devil May');

    await wait(hour);
    expect(request).toHaveBeenCalledTimes(2);
    expect(lookupState(other)).toBe('idle');
    expect(inBasket(other)).toMatchObject({ price: '£6.24', oldPrice: null, stats: null });
  });

  test('should answer another edition from the same search, for an hour', async () => {
    const request = answering(search);

    addToCart(seedOf(vergil));
    addToCart(seedOf(deluxe));
    await wait(10 * second);
    expect(request).toHaveBeenCalledTimes(1);
    expect(inBasket(deluxe)).toMatchObject({ price: '£8.24', oldPrice: '£32.99' });

    removeFromCart(deluxe);
    addToCart(seedOf(deluxe));
    await wait(10 * second);
    expect(request).toHaveBeenCalledTimes(1);

    clearCart();
    vi.setSystemTime(now + 2 * hour);
    addToCart(seedOf(deluxe));
    await wait(10 * second);
    expect(request).toHaveBeenCalledTimes(2);
  });

  test("should ask the site when the answer kept can't be read", async () => {
    const request = answering(search);
    vi.spyOn(memoizedFetches, 'get').mockResolvedValue('[{"storeId":');

    addToCart(seedOf(vergil));
    await wait();

    expect(request).toHaveBeenCalledTimes(1);
    expect(lookupState(vergil)).toBe('idle');
    expect(inBasket(vergil).oldPrice).toBe('£24.99');
  });

  test('should keep the price an item is added at over an earlier answer, unless its row is an old one', async () => {
    const request = answering(pricePage);

    addToCart(seedOf(vergil, onPage));
    await wait();
    removeFromCart(vergil);

    vi.setSystemTime(now + 30 * minute);
    const dearer = seedOf(vergil, { ...onPage, item: { price: '£24.99', discount: null } });
    addToCart(dearer);
    await wait();
    expect(inBasket(vergil)).toMatchObject({
      price: '£24.99',
      oldPrice: null,
      saleEnds: null,
      checkedAt: now + 30 * minute,
      stats: { rating: '4.8' }
    });

    removeFromCart(vergil);
    addToCart({ ...dearer, datedPrice: true });
    await wait();
    expect(inBasket(vergil)).toMatchObject({ price: '£6.24', oldPrice: '£24.99', checkedAt: now });
    expect(request).toHaveBeenCalledTimes(1);
  });

  test('should save the basket once for the add and once for the answer', async () => {
    answering(search);
    const save = vi.spyOn(globalThis, 'GM_setValue');

    addToCart(seedOf(vergil));
    expect(save).toHaveBeenCalledTimes(1);

    await wait();
    expect(inBasket(vergil).oldPrice).toBe('£24.99');
    expect(save).toHaveBeenCalledTimes(2);
  });

  test('should not ask for an item removed while it waited its turn', async () => {
    const request = answering(noMatch);

    addToCart(seedOf(other, { lookup: { kind: 'sales-search', terms: ['One'] } }));
    addToCart(seedOf(vergil, { lookup: { kind: 'sales-search', terms: ['Two'] } }));
    removeFromCart(vergil);
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(1);
  });

  test("should read a page's price only for the same product, but the game's figures for any", async () => {
    const request = answering(pricePage);

    addToCart(seedOf(vergil, onPage));
    addToCart(seedOf(other, { ...onPage, item: { price: '£1.00' } }));
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe('/game/Devil-May-Cry-5/price');
    expect(inBasket(vergil)).toMatchObject({ oldPrice: '£24.99', saleEndsExact: true, stats: { rating: '4.8' } });
    expect(inBasket(other)).toMatchObject({
      price: '£1.00',
      oldPrice: null,
      saleEnds: null,
      stats: { achievements: 55, rating: null }
    });
  });
});

describe('a failed lookup', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  test.each([429, 403, 500, '<html><body>Something else</body></html>'])(
    'should stop everything queued after %s, and never ask again by itself',
    async (answer) => {
      const request = answering(answer);

      addToCart(seedOf(vergil));
      addToCart(seedOf(other, onPage));
      await wait(24 * hour);

      expect(request).toHaveBeenCalledTimes(1);
      expect([lookupState(vergil), lookupState(other)]).toEqual(['failed', 'failed']);
      expect(inBasket(vergil).price).toBe('£6.24');
    }
  );

  test('should be what a page with no price on it gives', async () => {
    answering('<html><body>Something else</body></html>');
    addToCart(seedOf(vergil, onPage));
    await wait();

    expect(lookupState(vergil)).toBe('failed');
  });

  test('should be noted for the other tabs, with when it was asked', async () => {
    answering(500);
    addToCart(seedOf(vergil));
    await wait();

    expect([lastRequestKey, stoppedKey].map((key) => localStorage.getItem(key))).toEqual([String(now), String(now)]);
  });

  // Firefox fails it before pagehide, and Chrome after
  test.each(['beforeunload', 'pagehide'])(
    'should stop only its own tab when leaving the page cut it short (%s)',
    async (leaving) => {
      const cutShort = Promise.withResolvers<Response>();
      const request = stubPageFetch(() => cutShort.promise);
      addToCart(seedOf(vergil));
      addToCart(seedOf(other, onPage));
      await wait();

      window.dispatchEvent(new Event(leaving));
      cutShort.reject(new TypeError('NetworkError when attempting to fetch resource.'));
      await wait(10 * second);

      expect(localStorage.getItem(stoppedKey)).toBeNull();
      expect(request).toHaveBeenCalledTimes(1);
    }
  );

  test('should stop every tab when the page was to be left but stayed, and it failed later', async () => {
    const failing = Promise.withResolvers<Response>();
    stubPageFetch(() => failing.promise);
    addToCart(seedOf(vergil));
    await wait();

    window.dispatchEvent(new Event('beforeunload'));
    await wait(5 * second);
    failing.reject(new TypeError('Failed to fetch'));
    await wait();

    expect(localStorage.getItem(stoppedKey)).toBe(String(now + 5 * second));
  });

  test('should still be shown as failed on the next page', async () => {
    answering(500);
    addToCart(seedOf(vergil));
    await wait();

    reloadCart();

    expect(lookupState(vergil)).toBe('failed');
  });

  test("should ask nothing for a minute after any tab's failure, then retry when asked to", async () => {
    const request = answering(search);
    localStorage.setItem(stoppedKey, String(now - second));

    addToCart(seedOf(vergil));
    await wait();
    expect(request).not.toHaveBeenCalled();
    expect(lookupState(vergil)).toBe('failed');

    vi.setSystemTime(now + minute);
    refreshItem(vergil);
    await wait(second);
    expect(request).toHaveBeenCalledTimes(1);
    expect(lookupState(vergil)).toBe('idle');
  });

  test("should not hold up a retry, or drop the price it reads, once the computer's clock has been put back", async () => {
    const request = answering(500, search);
    addToCart(seedOf(vergil, { item: { price: '£9.99' } }));
    await wait();
    expect(lookupState(vergil)).toBe('failed');

    vi.setSystemTime(now - hour);
    refreshItem(vergil);
    await wait(second);
    expect(request).toHaveBeenCalledTimes(2);
    expect(lookupState(vergil)).toBe('idle');
    expect(inBasket(vergil)).toMatchObject({ price: '£6.24', oldPrice: '£24.99' });
  });

  test('should show a lookup its tab closed on as failed, once it has had time', () => {
    stubPageFetch(() => new Promise(() => undefined));
    addToCart(seedOf(vergil));

    // As a new page has it
    reloadCart();
    expect(lookupState(vergil)).toBe('looking');

    vi.setSystemTime(now + minute);
    expect(lookupState(vergil)).toBe('failed');
  });

  test("should show a lookup its tab closed on as failed once the computer's clock has been put back", () => {
    stubPageFetch(() => new Promise(() => undefined));
    addToCart(seedOf(vergil));
    reloadCart();

    vi.setSystemTime(now - hour);
    expect(lookupState(vergil)).toBe('failed');
  });
});

describe('a refresh', () => {
  test('should ask its own page once it is known, whatever is kept, but not within a minute', async () => {
    const request = answering(search, pricePage);
    addToCart(seedOf(vergil));
    await wait();

    refreshItem(vergil);
    await wait(10 * second);
    expect(request).toHaveBeenCalledTimes(1);

    await wait(minute);
    refreshItem(vergil);
    refreshItem(vergil);
    await wait(10 * second);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][0]).toBe('/products/53604/Devil-May-Cry-5--Vergil');
    expect(inBasket(vergil)).toMatchObject({ saleEndsExact: true, stats: { achievements: 55 } });
  });

  test("should ask the game's price page for an item added on it", async () => {
    const request = answering(pricePage);
    const url = `${site}/game/Devil-May-Cry-5/price`;
    addToCart(seedOf(vergil, { lookup: null, item: { url, checkedAt: now - hour } }));

    refreshItem(vergil);
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe('/game/Devil-May-Cry-5/price');
    expect(lookupState(vergil)).toBe('idle');
  });

  test("should keep an item's own lookup over the game's price page", async () => {
    const request = answering(noMatch);
    const url = `${site}/game/Devil-May-Cry-5/price`;
    const lookup = { kind: 'sales-search', terms: ['One'] } as const;
    addToCart(seedOf(other, { lookup: { ...lookup, terms: ['One'] }, item: { url, checkedAt: now - hour } }));
    await wait();
    await wait(minute);

    refreshItem(other);
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][0]).not.toBe('/game/Devil-May-Cry-5/price');
  });

  test('should wait a minute after a lookup that found nothing too', async () => {
    const request = answering(noMatch);
    const lookup = { kind: 'sales-search', terms: ['One'] } as const;
    addToCart(seedOf(other, { lookup: { ...lookup, terms: ['One'] }, item: { checkedAt: now - hour } }));
    await wait();

    refreshItem(other);
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(1);
  });

  test.each([
    { name: 'read it', answer: search },
    { name: 'found nothing', answer: noMatch },
    { name: 'failed', answer: 500 }
  ])('should be ready again a minute after a lookup that $name, and not before', async ({ answer }) => {
    const request = answering(answer);
    addToCart(seedOf(vergil, { lookup: { kind: 'sales-search', terms: ['One'] }, item: { checkedAt: now - hour } }));
    expect(refreshStateOf(vergil)).toBe('waiting');
    await wait(second);

    expect(refreshStateOf(vergil)).toBe('waiting');
    refreshItem(vergil);
    await wait(10 * second);
    expect(request).toHaveBeenCalledTimes(1);

    await wait(minute);
    expect(refreshStateOf(vergil)).toBe('ready');
    refreshItem(vergil);
    expect(refreshStateOf(vergil)).toBe('waiting');
    await wait(10 * second);
    expect(request).toHaveBeenCalledTimes(2);
  });

  test('should not be offered for an item with nowhere to read it from', () => {
    addToCart(seedOf(vergil, { lookup: null, item: { checkedAt: now - hour } }));

    expect(refreshStateOf(vergil)).toBe('none');
  });

  test('should ask for the item pressed alone, though others are out of date too', async () => {
    const request = answering(pricePage);
    const checkedAt = now - 48 * hour;
    addToCart(seedOf(other, { lookup: null, item: { checkedAt, saleEnds: now - 1, saleEndsExact: true } }));
    addToCart(
      seedOf(vergil, {
        lookup: null,
        item: {
          checkedAt,
          saleEnds: now - 1,
          saleEndsExact: true,
          url: `${site}/products/53604/Devil-May-Cry-5--Vergil`
        }
      })
    );

    refreshItem(vergil);
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(1);
    expect(inBasket(vergil).saleEnds).toBe(Date.UTC(2027, 0, 7, 9, 59, 59));
  });
});

describe('updateSeen', () => {
  const salesRows = (): BuyRow[] => {
    setHtml('@ta-x-test-views/xbox-store/sales.html', { url: `${site}/products/xbox-sales` });
    return findBuyRows(document);
  };

  test('should bring an item up to date for free, and save the lookup it was waiting on', async () => {
    const request = answering(noMatch);
    addToCart(seedOf(other, { lookup: { kind: 'sales-search', terms: ['One'] } }));
    addToCart(seedOf(vergil, { item: { price: '£9.99' } }));

    updateSeen(salesRows());
    await wait(10 * second);

    expect(request).toHaveBeenCalledTimes(1);
    expect(inBasket(vergil)).toMatchObject({ price: '£6.24', oldPrice: '£24.99' });
    expect(lookupState(vergil)).toBe('idle');
  });

  test('should save nothing while nothing has changed, until an hour has passed', () => {
    addToCart(seedOf(vergil, { lookup: null }));
    updateSeen(salesRows());
    const save = vi.spyOn(globalThis, 'GM_setValue');

    vi.setSystemTime(now + minute);
    updateSeen(salesRows());
    expect(save).not.toHaveBeenCalled();

    vi.setSystemTime(now + hour);
    updateSeen(salesRows());
    expect(save).toHaveBeenCalledTimes(1);
    expect(inBasket(vergil).checkedAt).toBe(now + hour);
  });

  test("should leave out an article's rows, whose prices may be long out of date", () => {
    setHtml('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html', {
      url: `${site}/news/xbox-countdown-sale-2026-bundles`
    });
    addToCart(seedOf(other, { lookup: null, item: { price: '£59.99' } }));

    updateSeen(findBuyRows(document));

    expect(inBasket(other).price).toBe('£59.99');
  });
});
