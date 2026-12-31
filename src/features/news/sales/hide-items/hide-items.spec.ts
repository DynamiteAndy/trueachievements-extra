import * as page from '@ta-x-page';
import { isAppliedLive, settings } from '@ta-x-storage';
import { setHtml, setSettings } from '@ta-x-test';

import { saleRowStates } from '../sale-tables.spec-helpers';

import hideItems from '.';

// The entry in front of the two hide features (each has its own spec): it starts both, each applying its own setting
// live, and its stop stops both
describe('news/sales/hide-items', () => {
  beforeEach(() => {
    setHtml('@ta-x-test-views/sale-article/unobtainable-picks.html');
  });

  test('should start both, each hiding while its own setting is on, and give every row back once stopped', () => {
    setSettings({
      'news.sales.hideOwnedItems': false,
      'news.sales.hideUnobtainableItems': true
    });
    // Each registers its setting while running, whatever its value, so a feature left out shows here
    const live = (): boolean[] =>
      [settings.news.sales.hideOwnedItems, settings.news.sales.hideUnobtainableItems].map(isAppliedLive);

    const stop = hideItems();
    expect(saleRowStates().filter(([, hidden]) => hidden)).toHaveLength(2);
    expect(live()).toEqual([true, true]);

    stop();
    expect(saleRowStates().filter(([, hidden]) => hidden)).toEqual([]);
    expect(live()).toEqual([false, false]);
  });

  test("should hide a table's rows from its one root", () => {
    setSettings({
      'news.sales.hideOwnedItems': false,
      'news.sales.hideUnobtainableItems': true
    });
    const ownRoots = [vi.spyOn(page, 'mount'), vi.spyOn(page, 'mountDetached'), vi.spyOn(page, 'partsRoot')];
    const tableRoots = vi.spyOn(page, 'sharedRootOf');

    onTestFinished(hideItems());

    const hidden = [...document.querySelectorAll('table.sale [data-row-hidden="true"]')];
    expect(hidden).toHaveLength(2);
    ownRoots.forEach((ownRoot) => expect(ownRoot).not.toHaveBeenCalled());
    expect(new Set(tableRoots.mock.results.map(({ value }) => value)).size).toBe(
      new Set(hidden.map((row) => row.closest('table'))).size
    );
  });
});
