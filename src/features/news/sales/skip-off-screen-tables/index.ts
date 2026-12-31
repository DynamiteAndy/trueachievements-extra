import { callAll } from '@ta-x-lib';
import { addClasses } from '@ta-x-page';
import { settings, whileSetting } from '@ta-x-storage';

import { saleTables } from '../sale-tables';

import styles from './styles';

const { autoSortBy, collapsibleGroups, hideOwnedItems, hideUnobtainableItems, ...labels } = settings.news.sales;

// The settings that change most of a table's rows
const changeRows = [
  settings.allPages.shoppingCart,
  autoSortBy,
  collapsibleGroups,
  hideOwnedItems,
  hideUnobtainableItems,
  labels.highlightWishlistItems,
  labels.highlightBundlesContainingWishlistItems
];

const skipOffScreenTables = (): (() => void) => {
  // Its scrolling wrapper, which already clips what sticks out of it: skipping clips too. A table without one is left
  const cleanups = [...document.querySelectorAll<HTMLTableElement>(saleTables)].map(({ parentElement, rows }) => {
    if (!parentElement?.matches('div.tab-w')) {
      return () => undefined;
    }

    const takeClassOff = addClasses(parentElement, styles.skipOffScreen);
    const hadStyle = parentElement.hasAttribute('style');
    parentElement.style.setProperty(styles.rowCount, String(rows.length));

    return () => {
      takeClassOff();
      parentElement.style.removeProperty(styles.rowCount);
      if (!hadStyle) {
        parentElement.removeAttribute('style');
      }
    };
  });

  return () => callAll(cleanups);
};

// Has the browser skip laying out the tables that are off screen, while a feature that changes their rows is on: a long
// article's thousands of rows would all be laid out again. sales/index.ts starts it before those features. The settings
// are registered as live by the features themselves. Returns the stop
export default (): (() => void) => whileSetting([], () => changeRows.some(({ value }) => value), skipOffScreenTables);
