import { fetchOk, memoizeFetchExtract } from '@ta-x-fetch';
import { storeId } from '@ta-x-site';

// The store ids of what the gamer's wishlist has to buy: the wishlisted games and DLC themselves, and the products
// containing one of them (editions, bundles, passes), which the wishlist lists beside each item
export interface WishlistProducts {
  items: Set<string>;
  containing: Set<string>;
}

// A listing is a product containing the item when the site calls it a bundle, or notes what of it is on the wishlist
// ("2 DLC, 1 on your wishlist"); the item's own says "Single game" or "DLC only"
const isContaining = (listing: Element): boolean =>
  listing.querySelector('.wl-pill.bundle') !== null ||
  (listing.querySelector('.wl-title small')?.textContent.includes('on your wishlist') ?? false);

const add = (ids: Set<string>, link: Element | null): void => {
  const id = storeId(link);
  if (id) {
    ids.add(id);
  }
};

// The suffix its extract is kept under, after the wishlist's address
export const wishlistIdsSuffix = '#store-ids';

// Only the two lists of ids are cached, not the wishlist page, so a sale article or a list of products opened later skips parsing it; a
// visit to the page reads them afresh. Its fetch is fetchOk's, looked up at each call
const fetchProducts = memoizeFetchExtract<{ items: string[]; containing: string[] }>(
  (url, options) => fetchOk(url, options),
  (wishlist) => {
    const products: WishlistProducts = { items: new Set(), containing: new Set() };

    for (const item of wishlist.querySelectorAll('.wl-item')) {
      // An item sold as itself alone has its buy link in its head instead of a list of listings
      add(products.items, item.querySelector('.wl-head .wl-price a'));

      for (const listing of item.querySelectorAll('.wl-row')) {
        add(isContaining(listing) ? products.containing : products.items, listing.querySelector('.wl-cost a'));
      }
    }

    return { items: [...products.items], containing: [...products.containing] };
  },
  wishlistIdsSuffix
);

// A gamer's wishlist, showing what's on sale
export const wishlistOnSaleUrl = (gamerPage: string): string => `${gamerPage}/wishlist?sale=1`;

// Kept a shorter while than other fetched pages, as what's on sale changes
const wishlistProducts = async (url: string): Promise<WishlistProducts> => {
  const { items, containing } = await fetchProducts(url, {}, { deleteAfter: { value: 1, period: 'hours' } });

  return { items: new Set(items), containing: new Set(containing) };
};

export const wishlistOnSale = (gamerPage: string): Promise<WishlistProducts> =>
  wishlistProducts(wishlistOnSaleUrl(gamerPage));

// Everything on it, for the lists that aren't only of sales
export const wholeWishlist = (gamerPage: string): Promise<WishlistProducts> =>
  wishlistProducts(`${gamerPage}/wishlist`);
