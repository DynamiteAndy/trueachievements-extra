import { addPageScript } from '@ta-x-page';

import { reloadSalesList } from './reload-sales-list';

// The site's own filter for the gamer's wishlist (the items on it and the products containing them): a hidden field with
// no control of its own, sent with the list's other filters
export const wishlistField = (): HTMLInputElement | null => document.querySelector('#txtMyWishListOnly');

const on = 'True';
const off = 'False';

export const isFilteredByWishlist = (): boolean => wishlistField()?.value === on;

// Puts the site's filter back to how the page starts, for a list that isn't filtered by it
export const clearWishlistField = (): void => {
  const field = wishlistField();
  if (field) {
    field.value = off;
  }
};

// Filters the list, or stops filtering it, straight away, as the dropdown's own options do
export const filterByWishlist = (only: boolean): void => {
  const field = wishlistField();
  if (field) {
    field.value = only ? on : off;
    addPageScript('ta-x-reload-sales-list', reloadSalesList).remove();
  }
};
