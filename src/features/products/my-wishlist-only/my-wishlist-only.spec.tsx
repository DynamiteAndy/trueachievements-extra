import * as taxPage from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { changeSettingLive, click, expectAppliesLive, find, required, setHtml, setSettings } from '@ta-x-test';

import myWishlistOnly from '.';

describe('products/my-wishlist-only', () => {
  const { myWishlistOnly: setting } = settings.products;
  const field = (): HTMLInputElement => find<HTMLInputElement>('#txtMyWishListOnly');
  // Our checkbox: the dropdown's only one without a name
  const checkbox = (): HTMLInputElement | null =>
    document.querySelector('#btnContentListFilter_Options input[type="checkbox"]:not([name])');
  let reload: ReturnType<typeof vi.spyOn>;

  const run = async (): Promise<void> => {
    onTestFinished(await myWishlistOnly());
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/xbox-sales/sale-list.html', {
      url: 'https://www.trueachievements.com/products/xbox-sales'
    });
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('GamerID=0');
    reload = vi.spyOn(taxPage, 'addPageScript').mockReturnValue(document.createElement('script'));
  });

  test("should add its checkbox last in the dropdown's Filters, unticked, asking the site for nothing", async () => {
    setSettings({ 'products.myWishlistOnly': true });

    await run();

    const filters = find('#btnContentListFilter_Options li.fp');
    const added = required(filters.lastElementChild);
    expect(added.contains(checkbox())).toBe(true);
    expect(required(added.previousElementSibling).contains(find('#chkExcludeNoAchievements'))).toBe(true);
    expect(required(checkbox()).checked).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  // The browser can restore the hidden field on the way back to the page, whose list comes unfiltered
  test('should start unfiltered when the browser has restored the field', async () => {
    setSettings({ 'products.myWishlistOnly': true });
    field().value = 'True';

    await run();

    expect([required(checkbox()).checked, field().value]).toEqual([false, 'False']);
    expect(reload).not.toHaveBeenCalled();
  });

  test.each([
    ['no gamer is signed in', () => vi.spyOn(document, 'cookie', 'get').mockReturnValue('')],
    ["the site's hidden field is missing", () => field().remove()],
    ['the dropdown is missing', () => find('#btnContentListFilter_Options').remove()]
  ])('should add nothing when %s', async (_, change) => {
    setSettings({ 'products.myWishlistOnly': true });
    change();

    await run();

    expect(checkbox()).toBeNull();
  });

  test('should apply live', async () => {
    setSettings({ 'products.myWishlistOnly': false });
    await run();

    await expectAppliesLive(setting);
    expect(reload).not.toHaveBeenCalled();
  });

  test('should give the whole list back when turned off while filtering', async () => {
    setSettings({ 'products.myWishlistOnly': true });
    await run();
    click(required(checkbox()));
    expect([field().value, reload.mock.calls.length]).toEqual(['True', 1]);

    await changeSettingLive(setting, false);

    expect(checkbox()).toBeNull();
    expect([field().value, reload.mock.calls.length]).toEqual(['False', 2]);
  });
});
