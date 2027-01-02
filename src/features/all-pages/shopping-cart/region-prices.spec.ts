import { mutationObserver } from '@ta-x-page';
import { find, setHtml, tick } from '@ta-x-test';

import { regionPrice } from './buy-rows';
import { regionPricesShown } from './region-prices';

describe('all-pages/shopping-cart/region-prices', () => {
  let stop: AbortController;
  const setPage = (path: string, cookie = 'ContentRecordRegionID=2'): void => {
    setHtml(`@ta-x-test-views/${path}.html`);
    vi.spyOn(document, 'cookie', 'get').mockReturnValue(cookie);
  };
  // As the site sends it, before its script switches the prices
  const article = 'sale-article/owned-picks';
  // Whether the wait is over, kept up to date as it goes
  const wait = async (): Promise<{ over: boolean }> => {
    const state = { over: false };
    void regionPricesShown(stop.signal).then(() => {
      state.over = true;
    });
    await tick();

    return state;
  };

  beforeEach(() => {
    stop = new AbortController();
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
  });

  afterEach(() => stop.abort());

  test.each([
    {
      name: 'the site shows the region',
      end: () => {
        find<HTMLElement>(regionPrice).style.display = 'none';
      }
    },
    { name: 'the page loads without it', end: () => window.dispatchEvent(new Event('load')) },
    { name: 'the cart is turned off', end: () => stop.abort() }
  ])('should wait on an article until $name, then stop watching', async ({ end }) => {
    const unregister = vi.fn();
    const watch = mutationObserver.onAttributeChange.bind(mutationObserver);
    vi.spyOn(mutationObserver, 'onAttributeChange').mockImplementation((...args) => {
      const stopWatching = watch(...args);
      return () => {
        unregister();
        stopWatching();
      };
    });
    setPage(article);
    const state = await wait();
    expect(state.over).toBe(false);

    end();
    await tick();

    expect(state.over).toBe(true);
    expect(unregister).toHaveBeenCalledOnce();
  });

  test.each([
    { name: 'for someone with no region saved', path: article, cookie: 'GamerID=12345' },
    { name: 'for a region saved as none', path: article, cookie: 'ContentRecordRegionID=0' },
    { name: "on a page without every region's prices", path: 'xbox-store/sales' }
  ])('should not wait $name', async ({ path, cookie }) => {
    setPage(path, cookie);

    expect((await wait()).over).toBe(true);
  });

  test('should not wait once the region is shown', async () => {
    setPage(article);
    find<HTMLElement>(regionPrice).style.display = 'none';

    expect((await wait()).over).toBe(true);
  });

  test('should not wait on a page that has loaded', async () => {
    setPage(article);
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('complete');

    expect((await wait()).over).toBe(true);
  });
});
