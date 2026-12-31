import { siteUrl } from './urls';

// A store id: 12 letters and digits (9MZ8F6B0SL7M)
const storeIdPart = /^[a-z0-9]{12}$/i;

// Where a buy link goes: the link's own address, the store address in it as written and parsed, and the product's id
export interface StoreLink {
  id: string;
  url: string;
  link: URL;
  store: URL;
}

// Reads a buy link. The site's (a sale row's price, a wishlist listing's) are `/ext?u=<store address>`, the address
// ending in the product's Xbox store id, which is the same in every region; a few add a SKU after it
// (`/9N5DLKQ7W3QX/0010`), so the id is the last part of the address shaped like one. Null for any other link
export const readStoreLink = (element: Element | null): StoreLink | null => {
  const href = element?.getAttribute('href');
  if (!href) {
    return null;
  }

  try {
    const link = new URL(href, siteUrl);
    const url = link.pathname === '/ext' ? link.searchParams.get('u') : null;
    const store = url ? new URL(url) : null;
    const id = store?.pathname.split('/').findLast((part) => storeIdPart.test(part));

    return url && store && id ? { id: id.toUpperCase(), url, link, store } : null;
  } catch {
    return null;
  }
};

// The Xbox store id a buy link goes to, or null for any other link
export const storeId = (link: Element | null): string | null => readStoreLink(link)?.id ?? null;

// The site's own buy link for a store address, by which the site is credited for what's bought. `s` says where on the
// site the link is (6 is a price or product page); without it the site sends the visitor to the store's front page
export const buyLinkUrl = (storeUrl: string): string => `${siteUrl}/ext?u=${encodeURIComponent(storeUrl)}&s=6`;
