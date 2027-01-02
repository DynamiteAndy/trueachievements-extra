import { faCartShopping } from '@fortawesome/free-solid-svg-icons/faCartShopping';
import { find, mountForTest, pressKey, renderElement, required } from '@ta-x-test';

import { shoppingCartOpen } from '../shopping-cart-open';
import styles from '../styles';

import { CartButton } from './CartButton';

describe('CartButton', () => {
  test('should render the cart as a keyboard button, with no count for an empty basket', () => {
    const button = renderElement(<CartButton count={0} />);

    expect([...button.classList]).toEqual([styles.jsButton, styles.button, 'ta-x-header-panel-button', 'gamer-page']);
    expect(['role', 'tabindex', 'aria-label', 'aria-expanded'].map((name) => button.getAttribute(name))).toEqual([
      'button',
      '0',
      'Basket',
      'false'
    ]);
    expect(find('svg path', button).getAttribute('d')).toBe(faCartShopping.icon[4]);
    expect(button.querySelector(`.${styles.count}`)).toBeNull();
  });

  test.each([
    { count: 1, label: 'Basket, 1 item' },
    { count: 4, label: 'Basket, 4 items' }
  ])('should show and say how many items it holds: $count', ({ count, label }) => {
    const button = renderElement(<CartButton count={count} />);

    expect(find(`.${styles.count}`, button).textContent).toBe(String(count));
    expect(button.getAttribute('aria-label')).toBe(label);
  });

  test('should open and close the basket from the keyboard, active while open', () => {
    const button = required(mountForTest(<CartButton count={0} />, document.createElement('div')).element);

    pressKey(button, 'Enter');
    expect(shoppingCartOpen.value).toBe(true);
    expect(button.classList).toContain('active');
    expect(button.getAttribute('aria-expanded')).toBe('true');

    pressKey(button, ' ');
    expect(shoppingCartOpen.value).toBe(false);
  });
});
