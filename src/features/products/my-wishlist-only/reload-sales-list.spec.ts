import vm from 'node:vm';

import { pageScript } from '@ta-x-page';

import { reloadSalesList } from './reload-sales-list';

// Run from its source in a context holding only the page's globals, as it is in the page
describe('products/my-wishlist-only reloadSalesList', () => {
  test("should run the site's filter of its sales list once", () => {
    const filterList = vi.fn();

    vm.runInNewContext(pageScript(reloadSalesList), { window: { AJAXList: { FilterList: filterList } } });

    expect(filterList).toHaveBeenCalledExactlyOnceWith('oContentList');
  });

  test('should do nothing, without throwing, on a page without it', () => {
    expect(() => vm.runInNewContext(pageScript(reloadSalesList), { window: {} })).not.toThrow();
  });
});
