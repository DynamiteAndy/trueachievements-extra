import { click, find, renderElement, required, mountForTest } from '@ta-x-test';

import { bundle, cartItem, daysFrom, stats } from '../shopping-cart.spec-helpers';
import styles from '../styles';

import type { CartItem } from '../types';

import { CartItemRow, type CartItemRowProps } from './CartItemRow';

describe('CartItemRow', () => {
  const now = Date.now();
  const render = (item: CartItem, props: Partial<CartItemRowProps> = {}) =>
    renderElement(
      <CartItemRow
        item={item}
        items={[item]}
        state="idle"
        refreshState="ready"
        now={now}
        onRemove={vi.fn()}
        onRefresh={vi.fn()}
        {...props}
      />
    );
  const text = (element: Element) => required(element.textContent).replace(/\s+/g, ' ').trim();
  const rows = (element: Element) =>
    [...element.querySelectorAll(`.${styles.details} .${styles.row}`)].map((row) => [...row.children].map(text));

  test('should show a game in three rows, with its prices', () => {
    const row = render(cartItem(now));

    expect(find(`.${styles.name} a`, row).getAttribute('href')).toBe('/game/Gears-of-War-4/achievements');
    expect(rows(row)).toEqual([
      ['4,653 TA', '48 achievements'],
      ['80-100 hrs', 'Rating 4.4'],
      ['60% off', 'Ends in 10 days']
    ]);
    expect(find('s', row).textContent).toBe('Was £54.99');
    expect(find('b', row).textContent).toBe('£21.99');
  });

  test("should link the achievements, saying when they're the base game's only", () => {
    const link = (baseGameOnly: boolean) =>
      find(`.${styles.row} a`, render(cartItem(now, { stats: stats({ baseGameOnly }) })));

    expect(link(true).getAttribute('href')).toBe('/game/Gears-of-War-4/achievements');
    expect(link(true).title).toBe('Base game achievements');
    expect(link(false).title).toBe('');
  });

  test('should leave out whatever is not known', () => {
    const row = render(
      cartItem(now, {
        url: null,
        image: null,
        oldPrice: null,
        discount: null,
        saleEnds: null,
        stats: stats({ taScore: null, achievementsUrl: null, completionTime: null, rating: null })
      })
    );

    expect(rows(row)).toEqual([['48 achievements']]);
    expect(row.querySelector('a, s, img')).toBeNull();
  });

  test('should say the end date is not known only for an item on sale', () => {
    const lastRow = (item: Partial<CartItem>) => rows(render(cartItem(now, { saleEnds: null, ...item }))).at(-1);

    expect(lastRow({})).toEqual(['60% off', 'End date not known']);
    expect(lastRow({ discount: null })).toEqual(['End date not known']);
    expect(lastRow({ discount: null, oldPrice: null })).toEqual(['80-100 hrs', 'Rating 4.4']);
  });

  test('should show an ended item with its normal price only, not counted', () => {
    const row = render(cartItem(now, { saleEnds: daysFrom(now, -2.5) }));

    expect(rows(row).at(-1)).toEqual(['Sale ended', 'Ended 2 days ago']);
    expect(text(find(`.${styles.prices}`, row))).toBe('£54.99');
    expect(find('b', row).title).toBe('Normal price when you added it. Not counted in the total.');
    expect(row).toHaveExactClasses([styles.item, styles.ended]);
  });

  test('should show a product of several games with no stats of its own, its games in a closed accordion', () => {
    const row = render(bundle(now));

    expect(rows(row)).toEqual([['70% off', 'Ends in 10 days']]);
    const accordion = find('.ta-x-accordion', row);
    expect(accordion.textContent).toBe('3 included games');
    expect(accordion.getAttribute('aria-expanded')).toBe('false');
    expect(row.querySelectorAll(`.${styles.includedGame} > img`)).toHaveLength(3);
    expect([...row.querySelectorAll(`.${styles.includedGame}`)].map(text)).toEqual([
      'Gears of War 44,653 TA 48 achievements 80-100 hrs',
      'Gears of War 33,890 TA 48 achievements 80-100 hrs',
      'Gears of War1,874 TA 41 achievements'
    ]);
  });

  test('should note the product in the basket a game is also part of', () => {
    const game = cartItem(now);

    expect(text(find(`.${styles.note}`, render(game, { items: [game, bundle(now)] })))).toBe(
      'Also in Gears of War Bundle (£29.99)'
    );
  });

  test.each([
    { name: 'a failed lookup', state: 'failed', days: 0, note: "Couldn't get full details" },
    { name: 'an item checked 8 days ago', state: 'idle', days: 8, note: 'Checked 8 days ago' }
  ] as const)('should offer to read the details again after $name', ({ state, days, note }) => {
    const onRefresh = vi.fn();
    const item = cartItem(now, { checkedAt: daysFrom(now, -days) });
    const { element } = mountForTest(
      <CartItemRow
        item={item}
        items={[item]}
        state={state}
        refreshState="ready"
        now={now}
        onRemove={vi.fn()}
        onRefresh={onRefresh}
      />,
      document.createElement('ul')
    );

    expect(text(find(`.${styles.note}`, element))).toBe(note);
    click(find(`.${styles.refresh}`, element));
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  test.each([
    { name: 'while the details are read', state: 'looking', title: 'Checking…', spins: true },
    { name: 'soon after a check', state: 'idle', title: 'Checked just now', spins: false },
    { name: 'soon after a check that failed', state: 'failed', title: 'Checked just now', spins: false }
  ] as const)('should not read them again $name, keeping the button focusable', ({ state, title, spins }) => {
    const onRefresh = vi.fn();
    const item = cartItem(now, { saleEnds: daysFrom(now, -3) });
    const { element } = mountForTest(
      <CartItemRow
        item={item}
        items={[item]}
        state={state}
        refreshState="waiting"
        now={now}
        onRemove={vi.fn()}
        onRefresh={onRefresh}
      />,
      document.createElement('ul')
    );
    const refresh = find<HTMLButtonElement>(`.${styles.refresh}`, element);

    click(refresh);

    expect(onRefresh).not.toHaveBeenCalled();
    expect(refresh.getAttribute('aria-disabled')).toBe('true');
    expect(refresh.disabled).toBe(false);
    expect(refresh.title).toBe(title);
    expect(refresh.classList.contains(styles.refreshing)).toBe(spins);
  });

  test.each([
    { name: 'its sale has ended', values: { saleEnds: daysFrom(now, -3) }, shown: true },
    { name: "its sale's end isn't known", values: { saleEnds: null }, shown: true },
    { name: 'it has no picture', values: { image: null }, shown: true },
    { name: "it hasn't been checked for a week", values: { checkedAt: daysFrom(now, -7) }, shown: true },
    { name: 'everything about it is known', values: { checkedAt: daysFrom(now, -6) }, shown: false },
    { name: "it isn't in a sale", values: { discount: null, oldPrice: null, saleEnds: null }, shown: false }
  ])('should offer a refresh only when needed: $name', ({ values, shown }) => {
    expect(render(cartItem(now, values)).querySelector(`.${styles.refresh}`) !== null).toBe(shown);
  });

  test('should offer no refresh when there is nowhere to read the item from', () => {
    const row = render(cartItem(now, { image: null }), { refreshState: 'none' });

    expect(row.querySelector(`.${styles.refresh}`)).toBeNull();
  });

  test('should say so while the details are read', () => {
    expect(text(find(`.${styles.note}`, render(cartItem(now), { state: 'looking' })))).toBe('Checking…');
  });
});
