import { click, mountForTest, required } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { cartItems, clearCart } from '../cart';
import { cartItem } from '../shopping-cart.spec-helpers';
import styles from '../styles';

import { AddToCartButton } from './AddToCartButton';

describe('AddToCartButton', () => {
  const seed = { item: cartItem(Date.now()), lookup: null };

  afterEach(() => clearCart());

  test('should add its item, then take it out when pressed again', () => {
    const parent = document.createElement('div');
    const button = required(mountForTest(<AddToCartButton seed={seed} />, parent).element);
    const label = () => button.getAttribute('aria-label');
    expect(label()).toBe('Add Gears of War 4 to your basket');

    click(button);
    expect(cartItems.value.map(({ storeId }) => storeId)).toEqual([seed.item.storeId]);
    expect(button.classList).toContain(styles.added);
    expect(label()).toBe('Remove Gears of War 4 from your basket');

    click(button);
    expect(cartItems.value).toEqual([]);
    expect(button.classList).not.toContain(styles.added);
  });

  test('should render again only for its own item, as a sale article has over a thousand of them', () => {
    const rendered = vi.fn();
    const watched = {
      ...seed,
      item: {
        ...cartItem(Date.now(), { storeId: 'watched' }),
        get name() {
          rendered();
          return 'TUNIC';
        }
      }
    };
    const parent = document.createElement('div');
    const root = mountForTest(<AddToCartButton seed={watched} />, parent);
    const other = required(mountForTest(<AddToCartButton seed={seed} />, document.createElement('div')).element);
    rendered.mockClear();

    click(other);
    expect(cartItems.value).toHaveLength(1);
    expect(rendered).not.toHaveBeenCalled();

    // Given a product that's in the basket, it shows that
    void act(() => root.render(<AddToCartButton seed={seed} />));
    expect(required(root.element).classList).toContain(styles.added);
  });

  test("should keep its press from the site's row around it", () => {
    const row = document.createElement('div');
    const onRowClick = vi.fn();
    row.addEventListener('click', onRowClick);

    click(required(mountForTest(<AddToCartButton seed={seed} />, row).element));

    expect(onRowClick).not.toHaveBeenCalled();
  });
});
