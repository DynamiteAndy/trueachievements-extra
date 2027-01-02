import { allConcurrently } from '@ta-x-lib';
import { ProductRegex } from '@ta-x-site';

import highlightWishlistItems from './highlight-wishlist-items';
import myWishlistOnly from './my-wishlist-only';

// Its tab in the settings menu (features/settings-tabs.tsx)
export { ProductsSettings } from './ProductsSettings';

export default async (): Promise<void> => {
  if (!ProductRegex.Test.productListUrl()) {
    return;
  }

  // Each applies live, handing back its stop, which nothing here needs
  await allConcurrently<unknown>('Products', [
    { name: 'products:highlight-wishlist-items', task: highlightWishlistItems },
    { name: 'products:my-wishlist-only', task: myWishlistOnly }
  ]);
};
