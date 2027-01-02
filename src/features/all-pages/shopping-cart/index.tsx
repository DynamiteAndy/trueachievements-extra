import { allConcurrently } from '@ta-x-lib';
import { mount, waitForElement } from '@ta-x-page';
import { settings, whileSetting } from '@ta-x-storage';

import type { VNode } from 'preact';

import { SettingsMenuStyles } from '../settings-menu';

import { addButtons } from './add-buttons';
import { cartItems, clearCart, followCart, lookupState, refreshItem, refreshStateOf, removeFromCart } from './cart';
import { CartButton } from './CartButton';
import { CartPanel } from './CartPanel';
import { shoppingCartOpen } from './shopping-cart-open';

const { shoppingCart: setting } = settings.allPages;

const Button = () => <CartButton count={cartItems.value.length} />;

const Panel = () => (
  <CartPanel
    items={cartItems.value}
    stateOf={lookupState}
    refreshStateOf={refreshStateOf}
    onRemove={removeFromCart}
    onClear={clearCart}
    onRefresh={refreshItem}
  />
);

// The settings menu waits for the site's gamer toggle, then its gamer panel, so its parts can come well after the page
const MENU_TIMEOUT_MS = 60_000;

// Puts a part of the basket straight after the settings menu's own, which has waited for its place in the site's page
const mountAfter = async (menuClass: string, part: VNode, signal: AbortSignal): Promise<void> => {
  const menuPart = await waitForElement(`.${menuClass}`, { signal, timeoutMs: MENU_TIMEOUT_MS });
  if (signal.aborted || !menuPart?.parentNode) {
    return;
  }

  const { unmount } = mount(part, menuPart.parentNode, menuPart.nextSibling);
  signal.addEventListener('abort', unmount, { once: true });
};

// The shopping cart while its setting is on, applied live: the cart after the wrench in the header, the basket after
// the settings menu, and the add buttons beside the prices. Returns the stop
export default (): (() => void) =>
  whileSetting(
    [setting],
    () => setting.value,
    async (signal) => {
      signal.addEventListener('abort', () => (shoppingCartOpen.value = false), { once: true });
      signal.addEventListener('abort', followCart(), { once: true });

      await allConcurrently<void>('Shopping Cart', [
        { name: 'shopping-cart:button', task: () => mountAfter(SettingsMenuStyles.jsWrench, <Button />, signal) },
        { name: 'shopping-cart:panel', task: () => mountAfter(SettingsMenuStyles.jsFeature, <Panel />, signal) },
        { name: 'shopping-cart:add-buttons', task: () => addButtons(signal) }
      ]);
    }
  );
