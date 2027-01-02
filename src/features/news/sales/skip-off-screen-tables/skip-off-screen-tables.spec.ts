import sheet from '@ta-x-scss/index.scss';
import { settings } from '@ta-x-storage';
import { changeSettingLive, setHtml, setSettings } from '@ta-x-test';

import styles from './styles';

import skipOffScreenTables from '.';

describe('news/sales/skip-off-screen-tables', () => {
  const skipped = (): (string | null)[] =>
    [...document.querySelectorAll(`.${styles.skipOffScreen}`)].map((wrapper) => wrapper.getAttribute('class'));
  const wrapperClasses = `tab-w ${styles.skipOffScreen}`;
  const start = (): void => {
    onTestFinished(skipOffScreenTables());
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/sale-article/shocktober-groups.html');
  });

  test('should leave the page alone while nothing changes the rows', () => {
    const before = document.body.innerHTML;

    start();

    expect(document.body.innerHTML).toBe(before);
  });

  test.each([
    'allPages.shoppingCart',
    'news.sales.autoSortBy',
    'news.sales.collapsibleGroups',
    'news.sales.hideOwnedItems',
    'news.sales.hideUnobtainableItems',
    'news.sales.highlightWishlistItems',
    'news.sales.highlightBundlesContainingWishlistItems'
  ] as const)('should have every table skipped while off screen with %s on', (path) => {
    setSettings({ [path]: true });

    start();

    expect(skipped()).toEqual([wrapperClasses, wrapperClasses]);
  });

  test('should follow the settings live, until the last is off', async () => {
    const before = document.body.innerHTML;
    setSettings({ 'allPages.shoppingCart': true });
    start();

    await changeSettingLive(settings.news.sales.collapsibleGroups, true);
    await changeSettingLive(settings.allPages.shoppingCart, false);
    expect(skipped()).toHaveLength(2);

    await changeSettingLive(settings.news.sales.collapsibleGroups, false);
    expect(document.body.innerHTML).toBe(before);
  });

  // The site's wrapper already clips what sticks out of it; whatever else holds a table may not
  test("should leave a table that isn't in the site's scrolling wrapper", () => {
    setHtml('@ta-x-test-views/sale-article/owned-picks.html');
    setSettings({ 'news.sales.collapsibleGroups': true });

    start();

    expect(document.querySelector('table.sale')).not.toBeNull();
    expect(skipped()).toEqual([]);
  });

  test("should size each table that's not drawn yet by its rows", () => {
    setSettings({ 'news.sales.collapsibleGroups': true });

    start();

    const tables = [...document.querySelectorAll<HTMLTableElement>('table.sale')];
    expect(tables.map(({ parentElement }) => parentElement?.style.getPropertyValue(styles.rowCount))).toEqual(
      tables.map(({ rows }) => String(rows.length))
    );
    const rule = new RegExp(`${styles.skipOffScreen}\\s*\\{([^}]*)`).exec(String(sheet))?.[1];
    expect(rule).toMatch(/content-visibility:\s*auto/);
    expect(rule).toContain(`var(${styles.rowCount})`);
  });
});
