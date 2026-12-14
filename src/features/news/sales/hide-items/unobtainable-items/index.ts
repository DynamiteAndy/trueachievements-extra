import { settings, whileSetting } from '@ta-x-storage';

import { saleRows } from '../../sale-tables';
import { hideSaleRows } from '../hide-sale-rows';

const { hideUnobtainableItems } = settings.news.sales;

// Hides each sale row flagged unobtainable; returns what gives them back
const hideUnobtainableRows = (): (() => void) => {
  const unobtainable = [...document.querySelectorAll<HTMLTableRowElement>(saleRows)].filter(
    (itemOnSale) => itemOnSale.querySelector('[src="/images/achievementflags/unobtainable.png"]') !== null
  );

  return hideSaleRows(unobtainable, 'Unobtainable Items');
};

// While the setting is on, live: turned off, the rows come back. Returns the stop
export default (): (() => void) =>
  whileSetting([hideUnobtainableItems], () => hideUnobtainableItems.value, hideUnobtainableRows);
