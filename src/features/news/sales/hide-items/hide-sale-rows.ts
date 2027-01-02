import { hideRows } from '@ta-x-ui';

import { saleTables } from '../sale-tables';

// Hides sale rows (given each row or a cell in it) for one of the hide features. They share the prefix, so hideRow
// merges their reasons on a row both hide ("Hide Owned Items and Unobtainable Items"). Returns what gives them back
export const hideSaleRows = (elements: HTMLElement[], hiddenBy: string): (() => void) =>
  hideRows(
    elements.map((element) => ({ element, method: 'table', prefix: 'Hide', hiddenBy })),
    saleTables
  );
