import { classNames, counted } from '@ta-x-lib';
import { Cart } from '@ta-x-ui';

import { HeaderPanelButton } from '../../shared/header-panel';
import { shoppingCartOpen } from '../shopping-cart-open';
import styles from '../styles';

// The cart in the site's header that opens and closes the basket, with how many items it holds
export const CartButton = ({ count }: { count: number }) => (
  <HeaderPanelButton
    open={shoppingCartOpen}
    label={count > 0 ? `Basket, ${counted(count, 'item')}` : 'Basket'}
    class={classNames(styles.jsButton, styles.button)}
  >
    <Cart />
    {count > 0 && <span class={styles.count}>{count}</span>}
  </HeaderPanelButton>
);
