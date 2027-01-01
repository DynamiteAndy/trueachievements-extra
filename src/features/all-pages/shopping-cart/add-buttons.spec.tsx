import * as page from '@ta-x-page';
import { find, setHtml, tick } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { addButtons } from './add-buttons';
import * as nextFrame from './after-next-frame';
import * as buyRows from './buy-rows';
import * as cart from './cart';
import { cartItem } from './shopping-cart.spec-helpers';
import styles from './styles';

vi.mock('./buy-rows');
vi.mock('./cart', { spy: true });

describe('all-pages/shopping-cart/add-buttons', () => {
  let stop: AbortController;
  const start = () => act(() => addButtons(stop.signal));
  const buttons = () => [...document.querySelectorAll(`.${styles.add}`)];
  const seenIds = () =>
    vi.mocked(cart.updateSeen).mock.calls.map(([rows]) => rows.map(({ seed }) => seed.item.storeId));
  // A list of buyable rows, each price link's id its item's
  const list = (...ids: string[]) =>
    `<ul>${ids.map((id) => `<li><a class="buy" id="${id}" href="/ext?u=${id}">£1</a><i></i></li>`).join('')}</ul>`;
  const show = async (html: string): Promise<void> => {
    await act(async () => {
      document.body.innerHTML = html;
      await tick();
    });
  };

  beforeEach(() => {
    stop = new AbortController();
    vi.mocked(cart.updateSeen).mockClear();
    vi.mocked(buyRows.findBuyRows).mockImplementation((root) =>
      [...root.querySelectorAll<HTMLAnchorElement>('a.buy')].map((buyLink) => ({
        buyLink,
        seed: { item: cartItem(Date.now(), { storeId: buyLink.id, name: buyLink.id }), lookup: null }
      }))
    );
  });

  afterEach(() => act(() => stop.abort()));

  test('should add a button straight after each price link', async () => {
    document.body.innerHTML = list('A', 'B');

    await start();

    expect(buttons().map((button) => button.previousElementSibling?.id)).toEqual(['A', 'B']);
    expect(seenIds()).toEqual([['A', 'B']]);
  });

  test('should give each table one root for all its buttons, and take off that of a table that goes', async () => {
    const mountRoot = vi.spyOn(page, 'partsRoot');
    const table = (...ids: string[]) =>
      `<table>${ids.map((id) => `<tr><td><a class="buy" id="${id}" href="/ext?u=${id}">£1</a></td></tr>`).join('')}</table>`;
    document.body.innerHTML = table('A', 'B') + table('C', 'D');
    await start();
    expect(mountRoot).toHaveBeenCalledTimes(2);

    // The first table goes and the other gains a row at its start
    const kept = buttons()[2];
    await act(async () => {
      find('table').remove();
      find('table tr').insertAdjacentHTML(
        'beforebegin',
        '<tr><td><a class="buy" id="E" href="/ext?u=E">£1</a></td></tr>'
      );
      await tick();
    });

    expect(mountRoot).toHaveBeenCalledTimes(2);
    expect(buttons().map((button) => button.previousElementSibling?.id)).toEqual(['E', 'C', 'D']);
    expect(buttons()[1]).toBe(kept);
  });

  test("should add a sale article's through its table's controller, and take them off once stopped", async () => {
    const ownRoot = vi.spyOn(page, 'partsRoot');
    document.body.innerHTML =
      '<table class="sale"><tr><td><a class="buy" id="A" href="/ext?u=A">£1</a></td></tr></table>';

    await start();
    expect(buttons().map((button) => button.previousElementSibling?.id)).toEqual(['A']);
    expect(ownRoot).not.toHaveBeenCalled();

    await act(() => stop.abort());
    expect(buttons()).toEqual([]);
  });

  test("should add a sale article's a frame after its other features change it", async () => {
    const frame = Promise.withResolvers<void>();
    vi.spyOn(nextFrame, 'afterNextFrame').mockReturnValue(frame.promise);
    document.body.innerHTML =
      '<table class="sale"><tr><td><a class="buy" id="A" href="/ext?u=A">£1</a></td></tr></table>';

    const running = addButtons(stop.signal);
    await tick();
    expect(buttons()).toEqual([]);

    await act(async () => {
      frame.resolve();
      await running;
    });
    expect(buttons()).toHaveLength(1);
  });

  test('should add none to a sale article if stopped while waiting for the frame', async () => {
    const frame = Promise.withResolvers<void>();
    vi.spyOn(nextFrame, 'afterNextFrame').mockReturnValue(frame.promise);
    document.body.innerHTML =
      '<table class="sale"><tr><td><a class="buy" id="A" href="/ext?u=A">£1</a></td></tr></table>';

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
    document.body.innerHTML = list('A');

    await start();

    expect(frame).not.toHaveBeenCalled();
    expect(buttons()).toHaveLength(1);
  });

  test("should leave a price page's discount straight after its price link, where the site fills it in", async () => {
    document.body.innerHTML =
      '<div class="price-info"><a class="buy" id="A" href="/ext?u=A">£1</a><div class="discount"></div></div>';

    await start();

    expect(find('.buy').nextElementSibling).toBe(find('.discount'));
    expect(buttons().map((button) => button.previousElementSibling)).toEqual([find('.discount')]);
  });

  test('should do nothing on a page with no rows', async () => {
    await start();
    await show('<a href="/ext?u=other">Buy</a>');

    expect(buttons()).toEqual([]);
    expect(cart.updateSeen).not.toHaveBeenCalled();
  });

  test('should read the page again only for a new buy link, not for any other', async () => {
    document.body.innerHTML = list('A');
    await start();
    vi.mocked(buyRows.findBuyRows).mockClear();

    const add = (html: string) =>
      act(async () => {
        document.body.insertAdjacentHTML('beforeend', html);
        await tick();
      });

    await add('<a href="/game/TUNIC/achievements">TUNIC</a>');
    expect(buyRows.findBuyRows).not.toHaveBeenCalled();

    await add('<p><a class="buy" id="B" href="/ext?u=B">£1</a></p>');
    expect(buyRows.findBuyRows).toHaveBeenCalledOnce();
    expect(buttons()).toHaveLength(2);
  });

  test('should not read the page again for rows it has read that are moved, as a sort does, only once they were gone', async () => {
    document.body.innerHTML = list('A', 'B');
    await start();
    vi.mocked(buyRows.findBuyRows).mockClear();
    const rows = find('ul');
    const [first] = rows.children;
    const change = (apply: () => void) =>
      act(async () => {
        apply();
        await tick();
      });

    await change(() => rows.append(first));
    expect(buyRows.findBuyRows).not.toHaveBeenCalled();
    expect(buttons().map((button) => button.previousElementSibling?.id)).toEqual(['B', 'A']);

    // Read without it, then put back
    await change(() => {
      first.remove();
      document.body.insertAdjacentHTML('beforeend', list('C'));
    });
    await change(() => rows.append(first));
    expect(buttons().map((button) => button.previousElementSibling?.id)).toEqual(['B', 'A', 'C']);
  });

  test('should add them again to a list the site puts in its place, updating the basket from it once', async () => {
    document.body.innerHTML = list('A', 'B');
    await start();

    await show(list('C', 'D'));

    expect(buttons().map((button) => button.previousElementSibling?.id)).toEqual(['C', 'D']);
    expect(seenIds()).toEqual([
      ['A', 'B'],
      ['C', 'D']
    ]);
  });

  test('should never add a second to a row, when more rows or links come', async () => {
    document.body.innerHTML = list('A');
    await start();

    await act(async () => {
      find('ul').insertAdjacentHTML('beforeend', '<li><a class="buy" id="B" href="/ext?u=B">£1</a></li>');
      document.body.insertAdjacentHTML('beforeend', '<a href="/ext?u=other">Buy</a>');
      await tick();
    });

    expect(buttons().map((button) => button.previousElementSibling?.id)).toEqual(['A', 'B']);
    expect(seenIds()).toEqual([['A'], ['B']]);
  });

  test('should follow a row the site fills with another item, keeping its link', async () => {
    document.body.innerHTML = list('A');
    await start();

    await act(async () => {
      find('.buy').id = 'B';
      document.body.insertAdjacentHTML('beforeend', '<a href="/ext?u=other">Buy</a>');
      await tick();
    });

    expect(buttons().map((button) => button.getAttribute('aria-label'))).toEqual(['Add B to your basket']);
  });

  test("should take up a row's fuller details once the page has them", async () => {
    document.body.innerHTML = list('A');
    const [row] = buyRows.findBuyRows(document);
    const plain = { ...row, seed: { ...row.seed, lookup: { kind: 'page', url: '/game/TUNIC/price' } as const } };
    vi.mocked(buyRows.findBuyRows).mockReturnValue([plain]);
    await start();

    vi.mocked(buyRows.findBuyRows).mockReturnValue([row]);
    await act(async () => {
      document.body.insertAdjacentHTML('beforeend', '<a href="/ext?u=other">Buy</a>');
      await tick();
    });

    expect(buttons()).toHaveLength(1);
    expect(vi.mocked(cart.updateSeen).mock.calls).toEqual([[[plain]], [[row]]]);
  });

  test("should follow an article's prices as the site switches region", async () => {
    document.body.innerHTML = '<a class="buy" id="A" href="/ext?u=A"><span class="spnRegion_1">$2</span></a>';
    const region = find<HTMLElement>('.spnRegion_1');
    const rowPriced = (price: string) => [
      {
        buyLink: find<HTMLAnchorElement>('.buy'),
        seed: { item: cartItem(Date.now(), { storeId: 'A', price }), lookup: null }
      }
    ];
    const switchTo = (display: string) =>
      act(async () => {
        region.style.display = display;
        await tick();
      });
    vi.mocked(buyRows.findBuyRows).mockReturnValue([]);
    await start();
    expect(buttons()).toEqual([]);

    vi.mocked(buyRows.findBuyRows).mockReturnValue(rowPriced('£1'));
    await switchTo('inline');
    vi.mocked(buyRows.findBuyRows).mockReturnValue(rowPriced('€3'));
    await switchTo('none');

    expect(buttons()).toHaveLength(1);
    expect(vi.mocked(cart.updateSeen).mock.calls.map(([rows]) => rows[0].seed.item.price)).toEqual(['£1', '€3']);

    vi.mocked(buyRows.findBuyRows).mockReturnValue([]);
    await switchTo('block');
    expect(buttons()).toEqual([]);
  });

  test.each([
    ['whose first link lists them both', ''],
    ['whose first link lists neither', '.spnRegion_2, .spnRegion_4, .spnRegion_6']
  ])('should follow an article from one region to another, %s', async (_, missing) => {
    const { findBuyRows } = await vi.importActual<typeof buyRows>('./buy-rows');
    vi.mocked(buyRows.findBuyRows).mockImplementation(findBuyRows);
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('ContentRecordRegionID=2');
    setHtml('@ta-x-test-views/sale-article/xbox-countdown-sale-2026.html', {
      url: 'https://www.trueachievements.com/news/xbox-countdown-sale-2026'
    });
    if (missing) {
      find('table.sale a[href*="/ext?"]')
        .querySelectorAll(missing)
        .forEach((price) => price.remove());
    }
    // As the site's script does: what's hidden already is left alone
    const showRegion = (region: string) =>
      act(async () => {
        document.querySelectorAll<HTMLElement>(buyRows.regionPrice).forEach((price) => {
          const display = price.classList.contains(`spnRegion_${region}`) ? 'inline' : 'none';
          if (price.style.display !== display) {
            price.style.display = display;
          }
        });
        await tick();
      });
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
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('ContentRecordRegionID=2');
    document.body.innerHTML =
      '<table class="sale"><tr><td><a class="buy" id="A" href="/ext?u=A"><span class="spnRegion_2">£1</span></a></td></tr></table>';
    vi.mocked(buyRows.findBuyRows).mockClear();

    const running = addButtons(stop.signal);
    await tick();
    expect(buyRows.findBuyRows).not.toHaveBeenCalled();

    await act(async () => {
      find<HTMLElement>('.spnRegion_2').style.display = 'inline';
      await running;
      await tick();
    });
    expect(buyRows.findBuyRows).toHaveBeenCalledOnce();
    expect(buttons()).toHaveLength(1);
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
    const { findBuyRows } = await vi.importActual<typeof buyRows>('./buy-rows');
    vi.mocked(buyRows.findBuyRows).mockImplementation(findBuyRows);
    setHtml('@ta-x-test-views/game-price/on-sale.html', {
      url: 'https://www.trueachievements.com/game/Rebel-Galaxy/price'
    });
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
    document.body.innerHTML = list('A');
    await start();

    await act(() => stop.abort());
    expect(buttons()).toEqual([]);

    await show(list('B'));
    expect(buttons()).toEqual([]);
  });
});
