import * as page from '@ta-x-page';
import { find, tick } from '@ta-x-test';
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

  test('should take the buttons off once stopped, and add no more', async () => {
    document.body.innerHTML = list('A');
    await start();

    await act(() => stop.abort());
    expect(buttons()).toEqual([]);

    await show(list('B'));
    expect(buttons()).toEqual([]);
  });
});
