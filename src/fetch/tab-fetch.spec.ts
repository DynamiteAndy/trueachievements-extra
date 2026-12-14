import { setHtml, stillParsing, useFakeTimers } from '@ta-x-test';

import {
  fetchInTab,
  handTabFetchBack,
  isChallengePage,
  isTabFetch,
  sweepTabFetches,
  tabFetchPrefix,
  tabFetchTimeoutMs
} from './tab-fetch';

const pageUrl = 'https://www.trueachievements.com/gamer/Gamertag/wishlist?sale=1';
const id = '00000000-0000-4000-8000-000000000001';
const key = `${tabFetchPrefix}${id}`;
// The address the background tab opens at, marked with its wait's id
const markedUrl = `${pageUrl}#ta-x-fetch=${id}`;

beforeEach(() => {
  vi.spyOn(crypto, 'randomUUID').mockReturnValue(id);
});

// The tab GM_openInTab gives back, kept to fire its onclose, with its close to check
const openedTab = (): Tampermonkey.OpenTabObject & { closeTab: ReturnType<typeof vi.fn> } => {
  const closeTab = vi.fn();
  const tab: Tampermonkey.OpenTabObject = { close: closeTab, closed: false, onclose: undefined };
  vi.mocked(GM_openInTab).mockReturnValue(tab);
  return Object.assign(tab, { closeTab });
};

// What the opened tab does once it has the page: writes it under the key
const handBack = (html: string): void => {
  const waited = JSON.parse(GM_getValue(key, '') as string) as object;
  GM_setValue(key, JSON.stringify({ ...waited, html }));
};

describe('fetchInTab', () => {
  // On a site page, as features ask for pages by their path
  beforeEach(() => {
    setHtml('@ta-x-test-views/empty.html', { url: 'https://www.trueachievements.com/news/sale' });
  });

  test('should open the page in a background tab, its address marked with the id it waits under', async () => {
    const tab = openedTab();
    const loading = fetchInTab(pageUrl).catch(() => undefined);

    expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(markedUrl, { active: false, insert: true, setParent: true });
    expect(JSON.parse(GM_getValue(key, '') as string)).toEqual({ at: expect.any(Number) });

    // Ends the wait, so the next test's request opens its own tab
    tab.onclose?.();
    await loading;
  });

  test('should resolve with the page the tab hands back, then close the tab and delete the value', async () => {
    const tab = openedTab();
    const loading = fetchInTab(pageUrl);

    handBack('<p>wishlist</p>');

    await expect(loading).resolves.toBe('<p>wishlist</p>');
    expect(tab.closeTab).toHaveBeenCalledOnce();
    expect(GM_getValue(key)).toBeUndefined();
  });

  test('should share one tab between requests for the same page', async () => {
    openedTab();
    const first = fetchInTab(pageUrl);
    const second = fetchInTab('/gamer/Gamertag/wishlist?sale=1');

    handBack('<p>wishlist</p>');

    await expect(Promise.all([first, second])).resolves.toEqual(['<p>wishlist</p>', '<p>wishlist</p>']);
    expect(GM_openInTab).toHaveBeenCalledOnce();
  });

  test('should reject when the tab is closed before handing the page back', async () => {
    const tab = openedTab();
    const loading = fetchInTab(pageUrl);

    tab.onclose?.();

    await expect(loading).rejects.toThrow(pageUrl);
    expect(GM_getValue(key)).toBeUndefined();
  });

  test('should give up, closing the tab, when the page never comes back', async () => {
    useFakeTimers();
    const tab = openedTab();
    const loading = fetchInTab(pageUrl);
    const rejected = expect(loading).rejects.toThrow(pageUrl);

    await vi.advanceTimersByTimeAsync(tabFetchTimeoutMs);

    await rejected;
    expect(tab.closeTab).toHaveBeenCalledOnce();
    expect(GM_getValue(key)).toBeUndefined();
  });

  test('should write its value and then close the tab when the page waiting for it is left', async () => {
    useFakeTimers({ toFake: ['Date'], now: 1000 });
    const tab = openedTab();
    // Tampermonkey drops a close with no write just before it
    const storedAtClose: unknown[] = [];
    tab.closeTab.mockImplementation(() => storedAtClose.push(GM_getValue(key)));
    const loading = fetchInTab(pageUrl).catch(() => undefined);

    vi.setSystemTime(2000);
    window.dispatchEvent(new Event('pagehide'));

    expect(storedAtClose).toEqual([JSON.stringify({ at: 2000 })]);
    // Kept, so the tab starts no feature if it's slow to close
    expect(GM_getValue(key)).toBeDefined();

    tab.onclose?.();
    await loading;
  });

  test('should leave a finished tab alone when the page is left', async () => {
    const tab = openedTab();
    const loading = fetchInTab(pageUrl);
    handBack('<p>wishlist</p>');
    await loading;

    window.dispatchEvent(new Event('pagehide'));

    expect(tab.closeTab).toHaveBeenCalledOnce();
  });

  test('should open a new tab for a page asked for again after the last one finished', async () => {
    openedTab();
    const first = fetchInTab(pageUrl);
    handBack('<p>first</p>');
    await first;

    const second = openedTab();
    const loading = fetchInTab(pageUrl).catch(() => undefined);

    expect(GM_openInTab).toHaveBeenCalledTimes(2);
    second.onclose?.();
    await loading;
  });
});

describe('isChallengePage', () => {
  test("should tell Cloudflare's check from a site page", () => {
    setHtml('@ta-x-test-views/cloudflare/challenge.html');
    expect(isChallengePage(document)).toBe(true);

    setHtml('@ta-x-test-views/gamer-wishlist/on-sale.html');
    expect(isChallengePage(document)).toBe(false);
  });
});

describe('in the tab', () => {
  const waitFor = (): void => GM_setValue(key, JSON.stringify({ at: Date.now() }));

  test('should know it was opened to hand its page back only while its marked wait is stored', () => {
    setHtml('@ta-x-test-views/gamer-wishlist/on-sale.html', { url: markedUrl });
    expect(isTabFetch()).toBe(false);

    waitFor();
    expect(isTabFetch()).toBe(true);
  });

  test("should run as a normal page at the waited-for address without the marker, as the user's own reload", () => {
    setHtml('@ta-x-test-views/gamer-wishlist/on-sale.html', { url: pageUrl });
    waitFor();

    expect(isTabFetch()).toBe(false);
    handTabFetchBack();
    expect(JSON.parse(GM_getValue(key, '') as string)).not.toHaveProperty('html');
  });

  test('should hand the page back under its marker when it ends at another address, as after a redirect', () => {
    setHtml('@ta-x-test-views/gamer-wishlist/on-sale.html', {
      url: `https://www.trueachievements.com/gamer/Other/wishlist#ta-x-fetch=${id}`
    });
    waitFor();

    expect(isTabFetch()).toBe(true);
    handTabFetchBack();
    expect(JSON.parse(GM_getValue(key, '') as string)).toHaveProperty('html', document.documentElement.outerHTML);
  });

  test('should hand the page back once it is parsed', () => {
    setHtml('@ta-x-test-views/gamer-wishlist/on-sale.html', { url: markedUrl });
    waitFor();
    const finishParse = stillParsing();

    handTabFetchBack();
    expect(JSON.parse(GM_getValue(key, '') as string)).not.toHaveProperty('html');

    finishParse();
    expect(JSON.parse(GM_getValue(key, '') as string)).toEqual({
      at: expect.any(Number),
      html: document.documentElement.outerHTML
    });
  });

  test("should hand nothing back from Cloudflare's check, which reloads into the page", () => {
    setHtml('@ta-x-test-views/cloudflare/challenge.html', { url: markedUrl });
    waitFor();

    handTabFetchBack();

    expect(JSON.parse(GM_getValue(key, '') as string)).not.toHaveProperty('html');
  });
});

describe('sweepTabFetches', () => {
  test('should delete only waits long past their time', () => {
    useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 21, 12) });
    const old = `${tabFetchPrefix}https://www.trueachievements.com/old`;
    GM_setValue(old, JSON.stringify({ at: Date.now() - tabFetchTimeoutMs * 3, html: '<p>old</p>' }));
    GM_setValue(key, JSON.stringify({ at: Date.now() - tabFetchTimeoutMs }));
    GM_setValue('other', JSON.stringify(1));

    sweepTabFetches();

    expect(GM_getValue(old)).toBeUndefined();
    expect(GM_getValue(key)).toBeDefined();
    expect(GM_getValue('other')).toBeDefined();
  });
});
