import { sharedRootOf, type SharedRoot } from '@ta-x-page';

import { saleTables } from '../sale-tables';

// The root shared by every feature that adds to the sale table an element is in, or null outside one
export const saleTableOf = (element: Element): SharedRoot | null => {
  const table = element.closest(saleTables);

  return table && sharedRootOf(table);
};
