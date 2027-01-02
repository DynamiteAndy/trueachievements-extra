import { signal } from '@preact/signals';
import {
  accessibilityViolations,
  click,
  elementOf,
  find,
  findByText,
  mountInPage,
  pressKey,
  required,
  setHtml,
  useFakeTimers
} from '@ta-x-test';
import { act } from 'preact/test-utils';

import { CartButton } from '../CartButton';
import { shoppingCartOpen } from '../shopping-cart-open';
import { bundle, cartItem, daysFrom } from '../shopping-cart.spec-helpers';
import styles from '../styles';

import type { CartItem, LookupState, RefreshState } from '../types';

import { CartPanel, type CartPanelProps } from './CartPanel';

describe('CartPanel', () => {
  const now = Date.now();
  const game = cartItem(now);
  const ended = cartItem(now, { storeId: 'ENDED', name: 'Ended', saleEnds: daysFrom(now, -3) });
  const actions = { onRemove: vi.fn(), onClear: vi.fn(), onRefresh: vi.fn() };
  const open = () =>
    act(() => {
      shoppingCartOpen.value = true;
    });
  const mountPanel = (items: CartItem[], props: Partial<CartPanelProps> = {}) =>
    elementOf(
      mountInPage(
        <CartPanel items={items} stateOf={() => 'idle'} refreshStateOf={() => 'ready'} {...actions} {...props} />
      ).root
    );
  const openPanel = async (items: CartItem[], props?: Partial<CartPanelProps>) => {
    const panel = mountPanel(items, props);
    await open();
    return panel;
  };
  const totals = (panel: Element) =>
    [...panel.querySelectorAll(`.${styles.totals} > div`)].map((row) => [...row.children].map((c) => c.textContent));

  beforeEach(() => {
    Object.values(actions).forEach((action) => action.mockReset());
  });

  test('should build nothing until it opens, in the shared panel, named Basket', async () => {
    const panel = mountPanel([game]);
    expect(find('.contents', panel).childElementCount).toBe(0);
    expect(panel.classList).toContain('ta-x-hide');

    await open();

    expect(panel.getAttribute('aria-label')).toBe('Basket');
    expect(panel.querySelectorAll(`.${styles.item}`)).toHaveLength(1);
    expect(panel.classList).toContain('open');
  });

  // Links and buttons aren't dimmed: the dark theme's links would be too faint to read
  test("should dim an ended item's details, but nothing that can be pressed, nor its Sale ended label", async () => {
    setHtml('@ta-x-test-views/home-page/header-signed-in.html', { styles: true });
    const endedBundle = bundle(now, { saleEnds: daysFrom(now, -3) });
    const panel = await openPanel([game, ended, endedBundle]);
    // Empty where no rule sets it
    const isDimmed = (part: Element): boolean => Number(getComputedStyle(part).opacity || 1) < 1;
    const dimmed = (row: Element): string[] =>
      [...row.querySelectorAll('*')].filter((part) => isDimmed(part)).map((part) => part.className);
    const [onSale, linked, unlinked] = panel.querySelectorAll(`.${styles.item}`);

    expect(dimmed(onSale)).toEqual([]);
    expect(dimmed(linked)).toEqual(expect.arrayContaining([styles.image, styles.rating, styles.prices]));
    // Its name is a link
    expect(dimmed(linked)).not.toContain(styles.name);
    expect(dimmed(unlinked)).toContain(styles.name);
    for (const pressable of panel.querySelectorAll(`a, button, [role="button"], .${styles.badge}`)) {
      for (let part: Element | null = pressable; part && part !== panel; part = part.parentElement) {
        expect(isDimmed(part)).toBe(false);
      }
    }
  });

  test('should say so when the basket is empty', async () => {
    const panel = await openPanel([]);

    expect(find('.contents', panel).textContent).toBe('Your basket is empty. Add items from the sales pages.');
  });

  test('should count the items and total those still on sale', async () => {
    const panel = await openPanel([game, bundle(now), ended]);

    expect(totals(panel)).toEqual([
      ['Total', '£51.98'],
      ['You save', '£103.00'],
      ['Items', '3']
    ]);
    expect(find('.ta-x-header-panel-footer', panel).textContent).toContain("1 ended sale isn't in the total");
  });

  test('should leave out what nothing in it has', async () => {
    const panel = await openPanel([cartItem(now, { oldPrice: null })]);

    expect(totals(panel)).toEqual([
      ['Total', '£21.99'],
      ['Items', '1']
    ]);
  });

  test('should open each item still on sale in the store, asking first above five', async () => {
    const items = Array.from({ length: 6 }, (_, index) =>
      cartItem(now, { storeId: `ITEM${index}`, storeUrl: `https://www.xbox.com/${index}` })
    );
    const openInTab = vi.mocked(GM_openInTab);
    const { root } = mountInPage(
      <CartPanel
        items={[...items.slice(0, 5), ended]}
        stateOf={() => 'idle'}
        refreshStateOf={() => 'ready'}
        {...actions}
      />
    );
    await open();
    const openAll = () => click(findByText('button', 'Open all in store', elementOf(root)));

    openAll();
    expect(elementOf(root).querySelector('dialog')).toBeNull();
    // By the site's own buy link, which is how the site is credited for what's bought
    expect(openInTab.mock.calls.map(([url]) => url)).toEqual(
      items
        .slice(0, 5)
        .map(({ storeUrl }) => `https://www.trueachievements.com/ext?u=${encodeURIComponent(storeUrl)}&s=6`)
    );

    openInTab.mockClear();
    void act(() =>
      root.render(<CartPanel items={items} stateOf={() => 'idle'} refreshStateOf={() => 'ready'} {...actions} />)
    );
    openAll();
    expect(find('dialog p', elementOf(root)).textContent).toBe('Open 6 tabs on the Xbox store?');
    expect(openInTab).not.toHaveBeenCalled();

    click(findByText('button', 'Open all', find('dialog', elementOf(root))));
    expect(openInTab).toHaveBeenCalledTimes(6);
  });

  test('should clear the basket only once agreed to', async () => {
    const panel = await openPanel([game]);
    const ask = () => {
      click(findByText('button', 'Clear basket', find('.ta-x-header-panel-footer', panel)));
      return find<HTMLDialogElement>('dialog', panel);
    };

    const dialog = ask();
    expect(dialog.open).toBe(true);
    expect(find('p', dialog).textContent).toBe('Remove 1 item from your basket?');
    expect(await accessibilityViolations(dialog)).toEqual([]);
    click(findByText('button', 'Cancel', dialog));
    expect(panel.querySelector('dialog')).toBeNull();
    expect(actions.onClear).not.toHaveBeenCalled();

    click(findByText('button', 'Clear basket', ask()));
    expect(panel.querySelector('dialog')).toBeNull();
    expect(actions.onClear).toHaveBeenCalledOnce();
  });

  test('should close only the question on a click outside it, and keep its Escape from the basket', async () => {
    const panel = await openPanel([game]);
    click(findByText('button', 'Clear basket', panel));

    pressKey(find('dialog button', panel), 'Escape');
    expect(shoppingCartOpen.value).toBe(true);

    click(find('dialog p', panel));
    expect(panel.querySelector('dialog')).not.toBeNull();
    click(find('dialog', panel));
    expect(panel.querySelector('dialog')).toBeNull();
    expect(shoppingCartOpen.value).toBe(true);
  });

  test('should hand on an item removed or read again', async () => {
    const panel = await openPanel([game, ended], { stateOf: () => 'failed' });

    click(find(`.${styles.remove}`, panel));
    expect(actions.onRemove).toHaveBeenCalledExactlyOnceWith(game.storeId);
    click(find(`.${styles.refresh}`, panel));
    expect(actions.onRefresh).toHaveBeenCalledExactlyOnceWith(game.storeId);
  });

  test('should move focus to the next item as one is removed, or the one before from the last', async () => {
    const panel = await openPanel([game, ended]);
    const [first, second] = [...panel.querySelectorAll<HTMLElement>(`.${styles.item}`)];

    click(find(`.${styles.remove}`, first));
    expect(document.activeElement).toBe(second);
    click(find(`.${styles.remove}`, second));
    expect(document.activeElement).toBe(first);
  });

  test('should move focus to the basket as its only item is removed', async () => {
    const panel = await openPanel([game]);
    const remove = find(`.${styles.remove}`, panel);
    remove.focus();

    click(remove);

    expect(document.activeElement).toBe(panel);
  });

  test('should move focus to the basket as it is cleared', async () => {
    const panel = await openPanel([game]);
    click(findByText('button', 'Clear basket', panel));
    const confirm = findByText('button', 'Clear basket', find('dialog', panel));
    confirm.focus();

    click(confirm);

    expect(document.activeElement).toBe(panel);
  });

  test('should keep focus on the refresh button as its item is read again', async () => {
    const panel = await openPanel([ended, game], { stateOf: () => 'failed' });
    const item = panel.querySelectorAll<HTMLElement>(`.${styles.item}`)[1];
    const refresh = find(`.${styles.refresh}`, item);
    refresh.focus();

    click(refresh);

    expect(document.activeElement).toBe(refresh);
  });

  test('should announce a refresh, and move focus to its item as the refresh button goes', async () => {
    const lookup = signal<LookupState>('failed');
    const panel = await openPanel([game], { stateOf: () => lookup.value });
    const status = find('[role="status"]', panel);
    const become = (state: LookupState) =>
      act(() => {
        lookup.value = state;
      });
    find(`.${styles.refresh}`, panel).focus();
    expect(status.textContent).toBe('');
    // The site's CSS hides a panel's own divs that aren't open, and a hidden status is never read out
    expect(status.matches('.contents > div:not(.open)')).toBe(false);

    await become('looking');
    expect(status.textContent).toBe('Checking Gears of War 4');

    await become('failed');
    expect(status.textContent).toBe("Couldn't check Gears of War 4");
    expect(document.activeElement).toBe(find(`.${styles.refresh}`, panel));

    await become('looking');
    await become('idle');
    expect(status.textContent).toBe('Checked Gears of War 4');
    expect(panel.querySelector(`.${styles.refresh}`)).toBeNull();
    expect(document.activeElement).toBe(find(`.${styles.item}`, panel));
  });

  test('should ready the refresh button by itself while the basket stays open', async () => {
    useFakeTimers();
    let refreshState: RefreshState = 'waiting';
    const panel = await openPanel([ended], { refreshStateOf: () => refreshState });
    const refresh = find(`.${styles.refresh}`, panel);
    const lookAgain = () =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
      });

    // Still waiting at the first two looks, so it has to keep looking
    await lookAgain();
    await lookAgain();
    expect(refresh.getAttribute('aria-disabled')).toBe('true');

    refreshState = 'ready';
    await lookAgain();

    expect(refresh.getAttribute('aria-disabled')).toBe('false');
    expect(vi.getTimerCount()).toBe(0);
  });

  test('should stop looking for a ready refresh button once the basket closes', async () => {
    useFakeTimers();
    await openPanel([ended], { refreshStateOf: () => 'waiting' });
    expect(vi.getTimerCount()).toBe(1);

    await act(() => {
      shoppingCartOpen.value = false;
    });

    expect(vi.getTimerCount()).toBe(0);
  });

  test('should give focus back to the cart when it closes from the refresh button', async () => {
    mountInPage(<CartButton count={1} />);
    const panel = await openPanel([ended]);
    find(`.${styles.refresh}`, panel).focus();

    await act(() => {
      pressKey(document.body, 'Escape');
    });

    expect(document.activeElement).toBe(find(`.${styles.jsButton}`));
  });

  test('should give focus back to the cart when it closes', async () => {
    mountInPage(<CartButton count={1} />);
    const panel = await openPanel([game]);
    expect(document.activeElement).toBe(panel);

    await act(() => {
      pressKey(document.body, 'Escape');
    });

    expect(shoppingCartOpen.value).toBe(false);
    expect(document.activeElement).toBe(required(document.querySelector(`.${styles.button}`)));
  });

  test('should have no accessibility problems', async () => {
    const panel = await openPanel([game, bundle(now), ended], { stateOf: () => 'failed' });

    expect(await accessibilityViolations(panel)).toEqual([]);
  });
});
