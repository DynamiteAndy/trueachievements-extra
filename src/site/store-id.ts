import { siteUrl } from './urls';

// A store id: 12 letters and digits (9MZ8F6B0SL7M)
const storeIdPart = /^[a-z0-9]{12}$/i;

// The Xbox store id a buy link goes to. The site's buy links (a sale row's price, a wishlist listing's) are
// `/ext?u=<store address>`, the address ending in the product's store id, which is the same in every region; a few
// add a SKU after it (`/9N5DLKQ7W3QX/0010`), so the id is the last part of the address shaped like one. Null for any
// other link
export const storeId = (link: Element | null): string | null => {
  const href = link?.getAttribute('href');
  if (!href) {
    return null;
  }

  try {
    const ext = new URL(href, siteUrl);
    const store = ext.pathname === '/ext' ? ext.searchParams.get('u') : null;
    const id = store ? new URL(store).pathname.split('/').findLast((part) => storeIdPart.test(part)) : undefined;

    return id?.toUpperCase() ?? null;
  } catch {
    return null;
  }
};

// The site's own buy link for a store address, by which the site is credited for what's bought. `s` says where on the
// site the link is (6 is a price or product page); without it the site sends the visitor to the store's front page
export const buyLinkUrl = (storeUrl: string): string => `${siteUrl}/ext?u=${encodeURIComponent(storeUrl)}&s=6`;
