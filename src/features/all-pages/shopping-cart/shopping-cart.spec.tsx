import { isAppliedLive, settings } from '@ta-x-storage';
import { changeSettingLive, click, find, neverFinds, required, setHtml, setSettings, tick } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { settingsMenu } from '../../settings-tabs';
import { settingsMenuOpen } from '../settings-menu/settings-menu-open';
import menuStyles from '../settings-menu/styles';

import { cartItems } from './cart';
import { shoppingCartOpen } from './shopping-cart-open';
import styles from './styles';

import startShoppingCart from '.';

// Started beside the settings menu, as the script starts them
describe('shopping-cart', () => {
  const getButton = () => document.querySelector<HTMLElement>(`.${styles.button}`);
  const getPanel = () => document.querySelector<HTMLElement>(`.${styles.panel}`);
  let stop: () => void;
  const start = () =>
    act(async () => {
      stop = startShoppingCart();
      await settingsMenu();
      await tick();
    });

  const signIn = (signedIn: boolean): void => {
    vi.spyOn(document, 'cookie', 'get').mockReturnValue(signedIn ? 'GamerID=52877' : '');
    setHtml(`@ta-x-test-views/home-page/header-signed-${signedIn ? 'in' : 'out'}.html`);
  };

  beforeEach(() => {
    signIn(true);
    setSettings({ 'allPages.shoppingCart': true });
  });

  afterEach(() => act(() => stop()));

  test.each([
    { name: 'signed in', signedIn: true },
    { name: 'signed out', signedIn: false }
  ])('should put the cart after the wrench and the basket after the settings menu, $name', async ({ signedIn }) => {
    signIn(signedIn);

    await start();

    expect(find(`.${menuStyles.wrench}`).nextElementSibling).toBe(required(getButton()));
    expect(find(`.${menuStyles.menu}`).nextElementSibling).toBe(required(getPanel()));
  });

  test('should add nothing while its setting is off, and come and go as it changes', async () => {
    setSettings({ 'allPages.shoppingCart': false });
    await start();
    expect([getButton(), getPanel()]).toEqual([null, null]);
    expect(isAppliedLive(settings.allPages.shoppingCart)).toBe(true);

    await changeSettingLive(settings.allPages.shoppingCart, true);
    expect(getButton()).not.toBeNull();
    expect(getPanel()).not.toBeNull();

    await act(() => {
      shoppingCartOpen.value = true;
    });
    await changeSettingLive(settings.allPages.shoppingCart, false);
    expect([getButton(), getPanel()]).toEqual([null, null]);
    expect(shoppingCartOpen.value).toBe(false);
  });

  test('should read and follow the saved basket only while its setting is on', async () => {
    const saved = (...storeIds: string[]): string =>
      JSON.stringify(
        storeIds.map((storeId) => ({
          item: { storeId },
          lookup: null,
          waitingSince: null,
          failed: false,
          triedAt: null
        }))
      );
    const ids = () => cartItems.value.map(({ storeId }) => storeId);
    setSettings({ 'allPages.shoppingCart': false });
    await start();

    GM_setValue('shoppingCart', saved('one'));
    expect(ids()).toEqual([]);

    await changeSettingLive(settings.allPages.shoppingCart, true);
    expect(ids()).toEqual(['one']);
    await act(() => GM_setValue('shoppingCart', saved('one', 'two')));
    expect(ids()).toEqual(['one', 'two']);

    await changeSettingLive(settings.allPages.shoppingCart, false);
    GM_setValue('shoppingCart', saved('one'));
    expect(ids()).toEqual(['one', 'two']);
  });

  test('should have only one of the basket and the settings menu open', async () => {
    await start();

    click(find(`.${menuStyles.wrench}`));
    click(required(getButton()));
    expect([settingsMenuOpen.value, shoppingCartOpen.value]).toEqual([false, true]);

    click(find(`.${menuStyles.wrench}`));
    expect([settingsMenuOpen.value, shoppingCartOpen.value]).toEqual([true, false]);
  });

  test('should add neither without the settings menu to go after', async () => {
    neverFinds('[data-tgl="nav-gamer"]', `.${menuStyles.jsWrench}`, `.${menuStyles.jsFeature}`);

    await start();

    expect([getButton(), getPanel()]).toEqual([null, null]);
  });
});
