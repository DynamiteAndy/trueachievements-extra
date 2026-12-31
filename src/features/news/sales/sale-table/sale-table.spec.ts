import { find, required } from '@ta-x-test';

import { saleTableOf } from './sale-table';

describe('news/sales/sale-table', () => {
  test('should be one for each sale table, and none outside one', () => {
    document.body.innerHTML =
      '<table class="sale"><tr><td id="cell"></td><td id="price"></td></tr></table>' +
      '<table class="sale"><tr><td id="other"></td></tr></table><p id="outside"></p>';
    const tableOf = (selector: string) => required(saleTableOf(find(selector)));

    expect(tableOf('#cell')).toBe(tableOf('#price'));
    expect(tableOf('#other')).not.toBe(tableOf('#cell'));
    expect(saleTableOf(find('#outside'))).toBeNull();
  });
});
