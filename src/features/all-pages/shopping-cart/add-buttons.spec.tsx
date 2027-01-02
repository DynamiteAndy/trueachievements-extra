import * as page from '@ta-x-page';
import { find, required, setHtml, tick } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { addButtons } from './add-buttons';
import * as nextFrame from './after-next-frame';
import * as buyRows from './buy-rows';
import * as cart from './cart';
import styles from './styles';

vi.mock('./buy-rows', { spy: true });
vi.mock('./cart', { spy: true });

describe('all-pages/shopping-cart/add-buttons', () => {
  const site = 'https://www.trueachievements.com';
  const hotList = ['xbox-store/hot-list', '/products/hot'] as const;
  const salesList = ['xbox-sales/sale-list', '/products/xbox-sales'] as const;
  const salesListAndBox = ['xbox-sales/sale-list-with-hot-content', '/products/xbox-sales'] as const;
  const article = ['sale-article/xbox-countdown-sale-2026', '/news/xbox-countdown-sale-2026'] as const;

  let stop: AbortController;
  const start = () => act(() => addButtons(stop.signal));
  const change = (apply: () => void) =>
    act(async () => {
      apply();
      await tick();
    });

  // A captured page, as someone in the United Kingdom sees it
  const open = ([fixture, path]: readonly [string, string]): void => {
    setHtml(`@ta-x-test-views/${fixture}.html`, { url: `${site}${path}` });
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('ContentRecordRegionID=2');
  };

  const buttons = () => [...document.querySelectorAll(`.${styles.add}`)];
  // What each button adds, in the page's order
  const adds = () =>
    buttons().map((button) => button.getAttribute('aria-label')?.slice('Add '.length, -' to your basket'.length));
  const seenNames = () => vi.mocked(cart.updateSeen).mock.calls.map(([rows]) => rows.map(({ seed }) => seed.item.name));

  // The hot list's products with a price to buy at, by name
  const hotItems = (): HTMLElement => find('.releases .items');
  const hotItem = (name: string): HTMLElement =>
    required(find(`.releases a[title="${name}"]`).closest<HTMLElement>('.items > div'));
  // Takes products off the page, for the site to show later
  const holdBack = (...names: string[]): HTMLElement[] =>
    names.map((name) => {
      const item = hotItem(name);
      item.remove();
      return item;
    });
  const hotNames = [
    'LEGO® The Incredibles',
    'Ghost Keeper',
    'Grim Idle',
    'Manhunt',
    'Call of Duty®: Black Ops (2010)',
    'DAVE THE DIVER',
    'Buddy Garden Xbox + Windows'
  ];
  // A buy link that's no row of the list's, as in a page's text
  const strayBuyLink = (): Node => find('.price a', hotItem('Ghost Keeper')).cloneNode(true);

  // The article's prices as its script shows them: the region's, or every one. What's hidden already is left alone
  const showRegion = (region: string) =>
    change(() =>
      document.querySelectorAll<HTMLElement>(buyRows.regionPrice).forEach((price) => {
        const display = region === 'every' || price.classList.contains(`spnRegion_${region}`) ? 'inline' : 'none';
        if (price.style.display !== display) {
          price.style.display = display;
        }
      })
    );

  beforeEach(() => {
    stop = new AbortController();
    vi.mocked(cart.updateSeen).mockClear();
    vi.mocked(buyRows.findBuyRows).mockClear();
  });

  afterEach(() => act(() => stop.abort()));

  test('should add a button straight after each price link', async () => {
    open(salesList);
    // No captured list has anything after a price link, so one is given something of the page's own
    find('.maintable a.price').after(find('.product-type').cloneNode(true));

    await start();

    expect(buttons().map((button) => button.previousElementSibling)).toEqual([
      ...document.querySelectorAll('.maintable a.price')
    ]);
    expect(seenNames()).toEqual([adds()]);
  });

  test('should give each table one root for all its buttons, and take off that of a table that goes', async () => {
    const mountRoot = vi.spyOn(page, 'partsRoot');
    open(salesListAndBox);
    const box = find('.hot-content article');
    const held = find(':scope > div', box);
    held.remove();
    await start();
    const inBox = () => buttons().filter((button) => box.contains(button));
    expect(mountRoot).toHaveBeenCalledTimes(2);
    expect(buttons()).toHaveLength(4 + 7);

    // The list goes and the box beside it gains a product at its start
    const kept = inBox();
    await change(() => {
      find('.maintable').remove();
      box.prepend(held);
    });

    expect(mountRoot).toHaveBeenCalledTimes(2);
    expect(adds()[0]).toBe('LEGO® The Incredibles');
    expect(buttons().slice(1)).toEqual(kept);
  });

  test("should add a sale article's through its tables' controllers, and take them off once stopped", async () => {
    const ownRoot = vi.spyOn(page, 'partsRoot');
    open(article);

    await start();
    expect(buttons().map((button) => button.previousElementSibling)).toEqual([
      ...document.querySelectorAll('table.sale a[href*="/ext?"]')
    ]);
    expect(ownRoot).not.toHaveBeenCalled();

    await act(() => stop.abort());
    expect(buttons()).toEqual([]);
  });

  test("should add a sale article's a frame after its other features change it", async () => {
    const frame = Promise.withResolvers<void>();
    vi.spyOn(nextFrame, 'afterNextFrame').mockReturnValue(frame.promise);
    open(article);

    const running = addButtons(stop.signal);
    await tick();
    expect(buttons()).toEqual([]);

    await act(async () => {
      frame.resolve();
      await running;
    });
    expect(buttons()).not.toEqual([]);
  });

  test('should add none to a sale article if stopped while waiting for the frame', async () => {
    const frame = Promise.withResolvers<void>();
    vi.spyOn(nextFrame, 'afterNextFrame').mockReturnValue(frame.promise);
    open(article);

    const running = addButtons(stop.signal);
    await tick();
    stop.abort();
    await act(async () => {
      frame.resolve();
      await running;
    });

    expect(buttons()).toEqual([]);
  });

  test('should not wait for a frame on a page with no sale table', async () => {
    const frame = vi.spyOn(nextFrame, 'afterNextFrame');
    open(salesList);

    await start();

    expect(frame).not.toHaveBeenCalled();
    expect(buttons()).not.toEqual([]);
  });

  test("should leave a price page's discount straight after its price link, where the site fills it in", async () => {
    open(['game-price/on-sale', '/game/Rebel-Galaxy/price']);

    await start();

    const discount = find('.price-info .discount');
    expect(find('.price-info .price').nextElementSibling).toBe(discount);
    expect(buttons().map((button) => button.previousElementSibling)).toEqual([discount]);
  });

  test('should do nothing on a page with buy links but no rows of ours', async () => {
    open(['gamer-wishlist/on-sale', '/gamer/Gamertag/wishlist?sale=1']);
    const buyLink = find('a[href*="/ext?"]');

    await start();
    await change(() => document.body.append(buyLink.cloneNode(true)));

    expect(buttons()).toEqual([]);
    expect(cart.updateSeen).not.toHaveBeenCalled();
  });

  test('should read the page again only for a new buy link, not for any other', async () => {
    open(hotList);
    const [held] = holdBack('Manhunt');
    await start();
    vi.mocked(buyRows.findBuyRows).mockClear();

    await change(() => document.body.append(find('a[title]', hotItem('Grim Idle')).cloneNode(true)));
    expect(buyRows.findBuyRows).not.toHaveBeenCalled();

    await change(() => hotItems().append(held));
    expect(buyRows.findBuyRows).toHaveBeenCalledOnce();
    expect(adds()).toEqual([...hotNames.filter((name) => name !== 'Manhunt'), 'Manhunt']);
  });

  test('should not read the page again for rows it has read that are moved, as a sort does, only once they were gone', async () => {
    open(hotList);
    const [held] = holdBack('Manhunt');
    const listed = hotNames.filter((name) => name !== 'Manhunt');
    await start();
    vi.mocked(buyRows.findBuyRows).mockClear();
    const [first, ...others] = listed;
    const moved = hotItem(first);

    await change(() => hotItems().append(moved));
    expect(buyRows.findBuyRows).not.toHaveBeenCalled();
    expect(adds()).toEqual([...others, first]);

    // Read without it, then put back
    await change(() => {
      moved.remove();
      hotItems().append(held);
    });
    await change(() => hotItems().prepend(moved));
    expect(adds()).toEqual([first, ...others, 'Manhunt']);
  });

  test('should add them again to a list the site puts in its place, updating the basket from it once', async () => {
    open(hotList);
    const next = ['Manhunt', 'DAVE THE DIVER'];
    const held = holdBack(...next);
    await start();

    await change(() => hotItems().replaceChildren(...held));

    expect(adds()).toEqual(next);
    expect(seenNames()).toEqual([hotNames.filter((name) => !next.includes(name)), next]);
  });

  test('should never add a second to a row, when more rows or links come', async () => {
    open(hotList);
    const [held] = holdBack('Manhunt');
    const listed = hotNames.filter((name) => name !== 'Manhunt');
    await start();

    await change(() => {
      hotItems().append(held);
      document.body.append(strayBuyLink());
    });

    expect(adds()).toEqual([...listed, 'Manhunt']);
    expect(seenNames()).toEqual([listed, ['Manhunt']]);
  });

  test('should follow a row the site fills with another item, keeping its link', async () => {
    open(hotList);
    const [other] = holdBack('Manhunt');
    const row = hotItem('Ghost Keeper');
    await start();

    await change(() => {
      const link = find('.price a', row);
      link.setAttribute('href', required(find('.price a', other).getAttribute('href')));
      find('a[title]', row).setAttribute('title', 'Manhunt');
      document.body.append(find('.price a', hotItem('Grim Idle')).cloneNode(true));
    });

    expect(adds()).toEqual(
      hotNames.filter((name) => name !== 'Manhunt').map((name) => (name === 'Ghost Keeper' ? 'Manhunt' : name))
    );
  });

  // The box beside the list sells one of its products too, and says less of it
  test("should take up a row's fuller details once the page has them", async () => {
    open(salesListAndBox);
    const { item } = buyRows.findBuyRows(document)[1].seed;
    const boxLink = find('.hot-content .price a');
    boxLink.setAttribute('href', `/ext?u=${encodeURIComponent(item.storeUrl)}`);
    boxLink.textContent = item.price;
    const list = find('.maintable');
    const place = required(list.parentElement);
    list.remove();
    await start();
    const boxRow = () =>
      vi
        .mocked(cart.updateSeen)
        .mock.calls.map(([rows]) => rows.find(({ buyLink }) => buyLink === boxLink)?.seed)
        .map((seed) => seed && { storeId: seed.item.storeId, toLookUp: seed.lookup !== null });
    expect(boxRow()).toEqual([{ storeId: item.storeId, toLookUp: true }]);

    await change(() => place.append(list));

    expect(boxRow()).toEqual([
      { storeId: item.storeId, toLookUp: true },
      { storeId: item.storeId, toLookUp: false }
    ]);
    expect(buttons()).toHaveLength(4 + 8);
  });

  test("should take a sale article's off while it shows every region's prices", async () => {
    open(article);
    await showRegion('2');
    await start();
    const all = buttons().length;
    expect(all).toBeGreaterThan(0);

    await showRegion('every');
    expect(buttons()).toEqual([]);

    await showRegion('4');
    expect(buttons()).toHaveLength(all);
  });

  test.each([
    ['whose first link lists them both', ''],
    ['whose first link lists neither', '.spnRegion_2, .spnRegion_4, .spnRegion_6']
  ])('should follow an article from one region to another, %s', async (_, missing) => {
    open(article);
    if (missing) {
      find('table.sale a[href*="/ext?"]')
        .querySelectorAll(missing)
        .forEach((price) => price.remove());
    }
    const seenPrices = () => vi.mocked(cart.updateSeen).mock.calls.map(([rows]) => rows[0].seed.item.price?.[0]);
    await showRegion('2');

    const watch = page.mutationObserver.onAttributeChange.bind(page.mutationObserver);
    const stopped = vi.fn();
    const watched = vi.spyOn(page.mutationObserver, 'onAttributeChange').mockImplementation((...args) => {
      const stopWatching = watch(...args);
      return () => {
        stopped(args[0]);
        stopWatching();
      };
    });
    await start();
    expect(watched).toHaveBeenCalled();

    await showRegion('4');
    expect(seenPrices()).toEqual(['£', '€']);

    await act(() => stop.abort());
    await showRegion('2');
    expect(seenPrices()).toHaveLength(2);
    expect(stopped.mock.calls.flat()).toEqual(watched.mock.calls.map(([price]) => price));
  });

  test("should read a sale article once, when the site shows the region's prices", async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    vi.spyOn(nextFrame, 'afterNextFrame').mockResolvedValue();
    open(article);
    // As the site sends it, before its script has shown a region's
    document.querySelectorAll(buyRows.regionPrice).forEach((price) => price.removeAttribute('style'));

    const running = addButtons(stop.signal);
    await tick();
    expect(buyRows.findBuyRows).not.toHaveBeenCalled();

    await showRegion('2');
    await act(() => running);
    expect(buyRows.findBuyRows).toHaveBeenCalledOnce();
    expect(buttons()).not.toEqual([]);
  });

  test("should follow a price page's region dropdown, until stopped", async () => {
    const watch = page.mutationObserver.onElementAdded.bind(page.mutationObserver);
    const stopped = vi.fn();
    const watched = vi.spyOn(page.mutationObserver, 'onElementAdded').mockImplementation((...args) => {
      const stopWatching = watch(...args);
      return () => {
        stopped(args[0]);
        stopWatching();
      };
    });
    open(['game-price/on-sale', '/game/Rebel-Galaxy/price']);
    const cookie = vi.spyOn(document, 'cookie', 'get').mockReturnValue('ContentRecordRegionID=2');
    // As the page's script does: the cookie first, then the link's contents
    const choose = (region: string, price: string) =>
      act(async () => {
        cookie.mockReturnValue(`ContentRecordRegionID=${region}`);
        find('[data-prices-full]').innerHTML = `${price} <i class="fa fa-shopping-cart"></i>`;
        await tick();
      });
    const seenPrices = () => vi.mocked(cart.updateSeen).mock.calls.map(([rows]) => rows[0].seed.item.price);
    await start();

    await choose('4', '€4.99');
    expect(seenPrices()).toEqual(['£3.99', '€4.99']);
    expect(buttons()).toHaveLength(1);

    await choose('0', '€4.99');
    expect(buttons()).toEqual([]);
    await choose('4', '€4.99');
    expect(buttons()).toHaveLength(1);

    vi.mocked(cart.updateSeen).mockClear();
    await act(() => stop.abort());
    await choose('2', '£3.99');
    expect(seenPrices()).toEqual([]);
    expect(buttons()).toEqual([]);
    expect(stopped.mock.calls.flat()).toEqual(expect.arrayContaining(watched.mock.calls.map(([selector]) => selector)));
  });

  test('should take the buttons off once stopped, and add no more', async () => {
    open(hotList);
    const [held] = holdBack('Manhunt');
    await start();

    await act(() => stop.abort());
    expect(buttons()).toEqual([]);

    await change(() => hotItems().append(held));
    expect(buttons()).toEqual([]);
  });
});
