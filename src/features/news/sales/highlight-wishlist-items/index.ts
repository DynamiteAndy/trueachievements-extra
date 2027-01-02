import { partsRoot } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { labelWishlistItems } from '@ta-x-ui';

import { saleTableOf } from '../sale-table';
import { saleRows } from '../sale-tables';

const { highlightWishlistItems, highlightBundlesContainingWishlistItems } = settings.news.sales;

// Labels a sale article's rows from the gamer's wishlist, live (labelWishlistItems). sales/index.ts starts it once the
// tables are parsed. Returns the stop
export default (): (() => void) =>
  labelWishlistItems({
    highlight: highlightWishlistItems,
    highlightContaining: highlightBundlesContainingWishlistItems,
    rows: saleRows,
    name: 'td:first-child a',
    partsIn: (table) => saleTableOf(table)?.partsOf('wishlist-labels') ?? partsRoot()
  });
