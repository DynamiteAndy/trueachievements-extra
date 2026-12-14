import { mount, whenParsed } from '@ta-x-page';
import { signedInGamerId } from '@ta-x-site';
import { settings, whileSetting } from '@ta-x-storage';

import { clearWishlistField, filterByWishlist, isFilteredByWishlist, wishlistField } from './filter-by-wishlist';
import { MyWishlistOnly } from './MyWishlistOnly';

const { myWishlistOnly } = settings.products;

const addCheckbox = (): (() => void) | undefined => {
  // The dropdown's first group, Filters
  const filters = document.querySelector('#btnContentListFilter_Options li.fp');

  if (!filters || !wishlistField() || !signedInGamerId()) {
    return undefined;
  }

  // The list comes unfiltered, but going back to the page can restore the field as it was left
  clearWishlistField();
  const { unmount } = mount(<MyWishlistOnly />, filters);

  return () => {
    unmount();
    // Without its checkbox there'd be no way to have the whole list back
    if (isFilteredByWishlist()) {
      filterByWishlist(false);
    }
  };
};

// Adds the checkbox to the sales list's View and Filter dropdown while the setting is on, live. Resolves with the stop
export default async (): Promise<() => void> => {
  await whenParsed();

  return whileSetting([myWishlistOnly], () => myWishlistOnly.value, addCheckbox);
};
