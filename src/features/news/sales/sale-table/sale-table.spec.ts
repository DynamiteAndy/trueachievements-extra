import { find, required, setHtml } from '@ta-x-test';

import { saleTableOf } from './sale-table';

describe('news/sales/sale-table', () => {
  test('should be one for each sale table, and none outside one', () => {
    setHtml('@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html');
    const [first, second] = document.querySelectorAll('table.sale');
    const tableOf = (element: Element) => required(saleTableOf(element));

    expect(tableOf(find('td', first))).toBe(tableOf(find('td.price', first)));
    expect(tableOf(find('td', second))).not.toBe(tableOf(find('td', first)));
    expect(saleTableOf(required(first.parentElement))).toBeNull();
  });
});
