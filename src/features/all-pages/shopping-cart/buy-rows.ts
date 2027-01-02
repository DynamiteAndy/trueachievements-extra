import { oneLine, toInt } from '@ta-x-lib';
import { GamesRegex, NewsRegex, ProductRegex, siteUrl } from '@ta-x-site';

import { saleRows } from '../../news/sales';

import { searchTerms } from './lookup-terms';
import {
  discountBetween,
  imageUrl,
  isEveryRegion,
  isPricePage,
  isProductPage,
  linkUrl,
  pricedLike,
  priceText,
  siteRegion,
  storeProduct,
  storeSlug
} from './product-fields';
import { readProductList } from './product-list';
import { pagePriceLink, readProductPage } from './product-page';

import type { BuyRow, CartItem, CartLookup } from './types';

const anyProductLink = 'a[href*="/game/"], a[href*="/products/"]';

// A row that shows only its name, link and price
const plainItem = (
  shown: Pick<CartItem, 'storeId' | 'storeUrl' | 'name' | 'url' | 'price'> & Partial<CartItem>
): CartItem => ({
  image: null,
  oldPrice: null,
  discount: null,
  saleEnds: null,
  saleEndsExact: false,
  checkedAt: Date.now(),
  stats: null,
  includedGames: [],
  ...shown
});

const pageLookup = (url: string | null): CartLookup | null =>
  url !== null && (isProductPage(url) || isPricePage(url)) ? { kind: 'page', url } : null;

const salesRows = (root: ParentNode): BuyRow[] =>
  readProductList(root).map(({ buyLink, item }) => ({ buyLink, seed: { item, lookup: null } }));

const latestRows = (root: ParentNode): BuyRow[] =>
  readProductList(root).map(({ buyLink, item }) => ({ buyLink, seed: { item, lookup: pageLookup(item.url) } }));

const hotEntries = (entries: Iterable<Element>): BuyRow[] =>
  [...entries].flatMap((entry) => {
    const buyLink = entry.querySelector<HTMLAnchorElement>('.price a');
    const product = storeProduct(buyLink);
    // A sale's old price is in the same link, after the price: £17.49<small>34.99</small>, without its currency
    const old = buyLink?.querySelector('small');
    const price = priceText(old?.previousSibling ?? buyLink);
    const link = entry.querySelector(anyProductLink);

    if (!buyLink || !product || price === null || !link) {
      return [];
    }

    const url = linkUrl(link);
    const oldPrice = pricedLike(price, priceText(old ?? null));

    return [
      {
        buyLink,
        seed: {
          item: plainItem({
            storeId: product.id,
            storeUrl: product.url,
            name: link.getAttribute('title') ?? oneLine(link),
            url,
            image: imageUrl(entry.querySelector('img')),
            price,
            oldPrice,
            discount: discountBetween(price, oldPrice)
          }),
          lookup: pageLookup(url)
        }
      }
    ];
  });

const hotRows = (root: ParentNode): BuyRow[] => hotEntries(root.querySelectorAll('.releases .items > *'));

// The Hot Content box beside many pages, whose entries are Hot's
const hotBoxRows = (root: ParentNode): BuyRow[] => hotEntries(root.querySelectorAll('.hot-content article > div'));

// The Purchase Options box beside a game's pages, with an entry for each edition
const purchaseOptionRows = (root: ParentNode): BuyRow[] =>
  [...root.querySelectorAll('.content-options .button-holder')].flatMap((buttons) => {
    const details = buttons.parentElement;
    const buyLink = buttons.querySelector<HTMLAnchorElement>('a[href*="/ext?"]');
    const product = storeProduct(buyLink);
    const price = priceText(details?.querySelector('.price > span:not(.strk)') ?? null);
    const url = linkUrl(buttons.querySelector(anyProductLink));

    if (!details || !buyLink || !product || price === null || url === null) {
      return [];
    }

    const oldPrice = priceText(details.querySelector('.price > .strk'));

    return [
      {
        buyLink,
        seed: {
          item: plainItem({
            storeId: product.id,
            storeUrl: product.url,
            name: oneLine(details.querySelector(':scope > span')),
            url,
            image: imageUrl(details.parentElement?.querySelector('img') ?? null),
            price,
            oldPrice,
            discount: discountBetween(price, oldPrice)
          }),
          lookup: pageLookup(url)
        }
      }
    ];
  });

// One region's price in an article's buy link
export const regionPrice = '[class*="spnRegion_"]';

// The site sends an article with the United States' prices showing, then its script shows the chosen region's, giving
// each price a style as it does. One showing without a style is therefore no one's choice yet
const isChosen = (region: Element): boolean => region.hasAttribute('style') || siteRegion() === '1';

// An article's buy link holds every region's price, all but the chosen region's hidden. Null when the user chose to see
// them all, as no one price is theirs, and until the site has shown the chosen one. An older article's holds just the one
const shownPrice = (buyLink: Element): string | null => {
  const regions = [...buyLink.querySelectorAll<HTMLElement>(regionPrice)];
  const shown = regions.filter((region) => region.style.display !== 'none');

  if (regions.length === 0) {
    return priceText(buyLink);
  }

  return shown.length === 1 && isChosen(shown[0]) ? priceText(shown[0]) : null;
};

const articleRows = (root: ParentNode): BuyRow[] =>
  [...root.querySelectorAll(saleRows)].flatMap((row) => {
    // The first is the row's own: a bundle's row links the games in it too
    const link = row.querySelector(anyProductLink);
    const buyLink = row.querySelector<HTMLAnchorElement>('a[href*="/ext?"]');
    const product = storeProduct(buyLink);
    const price = buyLink && shownPrice(buyLink);
    const url = linkUrl(link);

    if (!buyLink || !product || !price || url === null) {
      return [];
    }

    const name = oneLine(link);
    const discount = [...row.querySelectorAll('td')]
      .map((cell) => cell.textContent)
      .find((text) => /^\s*-?\d+%\s*$/.test(text));

    return [
      {
        buyLink,
        seed: {
          item: plainItem({
            storeId: product.id,
            storeUrl: product.url,
            name,
            url,
            price,
            discount: toInt(discount?.replace('-', ''))
          }),
          lookup: pageLookup(url) ?? {
            kind: 'sales-search',
            // Worked out when a lookup asks: an article has thousands of rows, and few are added
            get terms() {
              return searchTerms({ name, storeSlug: storeSlug(product), gameUrl: url });
            }
          },
          datedPrice: true
        }
      }
    ];
  });

const pageRow = (root: ParentNode): BuyRow[] => {
  const buyLink = pagePriceLink(root);
  const item = readProductPage(root, `${siteUrl}${window.location.pathname}`);

  return buyLink && item ? [{ buyLink, seed: { item, lookup: null } }] : [];
};

// The buyable rows a page is about
const mainRows = (root: ParentNode): BuyRow[] => {
  if (ProductRegex.Test.xboxSalesUrl()) {
    return salesRows(root);
  }

  if (ProductRegex.Test.latestProductsUrl()) {
    return latestRows(root);
  }

  if (ProductRegex.Test.hotProductsUrl()) {
    return hotRows(root);
  }

  if (NewsRegex.Test.newsUrl()) {
    return articleRows(root);
  }

  return ProductRegex.Test.productUrl() || GamesRegex.Test.priceUrl() ? pageRow(root) : [];
};

// Every buyable row on the current page, those of the boxes beside it last, or [] on a page with none. A box shows less
// than the page's own rows, so a product in both has the page's details, but not an article's, whose price may be old.
// None with every region chosen
export const findBuyRows = (root: ParentNode): BuyRow[] => {
  if (isEveryRegion()) {
    return [];
  }

  const main = mainRows(root);
  const known = new Map(main.filter(({ seed }) => !seed.datedPrice).map(({ seed }) => [seed.item.storeId, seed]));
  const boxed = [...hotBoxRows(root), ...purchaseOptionRows(root)];

  return [...main, ...boxed.map(({ buyLink, seed }) => ({ buyLink, seed: known.get(seed.item.storeId) ?? seed }))];
};
