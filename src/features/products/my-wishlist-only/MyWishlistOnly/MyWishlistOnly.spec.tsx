import * as taxPage from '@ta-x-page';
import { accessibilityViolations, click, find, mountForTest, setHtml } from '@ta-x-test';

import { reloadSalesList } from '../reload-sales-list';

import { MyWishlistOnly } from './MyWishlistOnly';

describe('MyWishlistOnly', () => {
  const mountIt = (): HTMLInputElement => {
    const { element } = mountForTest(<MyWishlistOnly />, find('#btnContentListFilter_Options li.fp'));

    return find<HTMLInputElement>('input', element);
  };
  const field = (): string => find<HTMLInputElement>('#txtMyWishListOnly').value;

  beforeEach(() => {
    setHtml('@ta-x-test-views/xbox-sales/sale-list.html');
  });

  test("should set the site's filter and reload its list at each tick and untick", () => {
    const pageScript = vi.spyOn(taxPage, 'addPageScript').mockReturnValue(document.createElement('script'));
    const checkbox = mountIt();
    expect([checkbox.checked, field()]).toEqual([false, 'False']);

    click(checkbox);
    expect([checkbox.checked, field()]).toEqual([true, 'True']);
    expect(pageScript).toHaveBeenCalledExactlyOnceWith('ta-x-reload-sales-list', reloadSalesList);

    click(checkbox);
    expect([checkbox.checked, field()]).toEqual([false, 'False']);
    expect(pageScript).toHaveBeenCalledTimes(2);
  });

  // Every named field in the dropdown goes in the site's requests
  test("should have the site's checkbox markup, with no name", () => {
    const checkbox = mountIt();
    const sites = find('#chkExcludeNoAchievements');
    const classesOf = (input: Element): (string | undefined)[] => [
      input.className,
      input.nextElementSibling?.className,
      input.parentElement?.className
    ];

    expect(classesOf(checkbox)).toEqual(classesOf(sites));
    expect(checkbox.labels?.[0].textContent).toBe('My wishlist only');
    expect(checkbox.hasAttribute('name')).toBe(false);
  });

  test('should have no accessibility violations', async () => {
    const checkbox = mountIt();

    expect(await accessibilityViolations(checkbox.closest('.frm-chk') as HTMLElement)).toEqual([]);
  });
});
