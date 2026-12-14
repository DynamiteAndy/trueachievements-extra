import { whenParsed } from '@ta-x-page';
import { ProductRegex } from '@ta-x-site';
import { settings } from '@ta-x-storage';
import { labelWishlistItems, wholeWishlist, wishlistOnSale } from '@ta-x-ui';

const { highlightWishlistItems, highlightBundlesContainingWishlistItems } = settings.products;

// An item's Game, Add-on or Bundle badge, in one of the rows under its name's. A bundle that lists its games has none
const badgeOf = (nameRow: Element): Element | null => {
  for (let row = nameRow.nextElementSibling; row && !row.matches('.top-line'); row = row.nextElementSibling) {
    const badge = row.querySelector('.product-type');

    if (badge) {
      return badge;
    }
  }

  return null;
};

// Labels the items of the site's product lists from the gamer's wishlist, live (labelWishlistItems). A search, a filter or another page
// replaces the list's table, so each new one is labelled too. Resolves with the stop
export default async (): Promise<() => void> => {
  await whenParsed();

  // Hot has cards in place of the other lists' table, each with its badge
  const list = ProductRegex.Test.hotProductsUrl()
    ? {
        rows: '.releases .items > *',
        name: 'a[title]',
        badgeOf: (card: Element) => card.querySelector('.pills > :last-child')
      }
    : { rows: '#oContentList tr', name: '.title-details a', badgeOf, replacedList: '#oContentList .listview' };

  return labelWishlistItems({
    highlight: highlightWishlistItems,
    highlightContaining: highlightBundlesContainingWishlistItems,
    lookUp: ProductRegex.Test.xboxSalesUrl() ? wishlistOnSale : wholeWishlist,
    ...list
  });
};
