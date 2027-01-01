import { mutationObserver, partsRoot, type PartsRoot, type PlacedPart, portalPlace, whenParsed } from '@ta-x-page';

import { saleTableOf } from '../../news/sales/sale-table';
import { saleTables } from '../../news/sales/sale-tables';

import { AddToCartButton } from './AddToCartButton';
import { afterNextFrame } from './after-next-frame';
import { findBuyRows, regionPrice } from './buy-rows';
import { updateSeen } from './cart';
import { pagePriceLink } from './product-page';
import { regionPricesShown } from './region-prices';

import type { CartSeed } from './types';

interface Button {
  seed: CartSeed;
  placed: PlacedPart;
}

// A price page's script writes the sale's discount and time left into whatever follows the price link, so there the button
// goes last, and the styles show it beside the price
const buttonPlace = (buyLink: HTMLAnchorElement, parent: Node): Element =>
  portalPlace(parent, buyLink.closest('.price-info') ? null : buyLink.nextSibling);

const buyLinks = 'a[href*="/ext?"]';

const tableOf = (buyLink: HTMLAnchorElement): Element => buyLink.closest('table') ?? document.body;

// A sale article's table has a controller, which News's sale features add to as well
const partsIn = (table: Element): PartsRoot => saleTableOf(table)?.partsOf('shopping-cart') ?? partsRoot();

// Puts an add button beside each price on the page, and beside those of a list the site puts in its place (a search, a
// filter, another page), until `signal` aborts. The basket is brought up to date from each list once, as it's first
// shown. An article's buttons take up another region's prices when it shows them, but the basket's items don't
export const addButtons = async (signal: AbortSignal): Promise<void> => {
  await whenParsed();
  await regionPricesShown(signal);
  // A sale article's other features change most of its rows at the same moment: drawn first, the two don't add up to one
  // long freeze
  if (document.querySelector(saleTables)) {
    await afterNextFrame();
  }
  if (signal.aborted) {
    return;
  }

  let nextKey = 0;
  const tables = new Map<Element, { parts: PartsRoot; buttons: Map<HTMLAnchorElement, Button> }>();

  // Every buy link there at the last read, those without a button too
  let read = new Set<Element>();

  const update = (): void => {
    read = new Set(document.querySelectorAll(buyLinks));
    const rows = findBuyRows(document);
    const rowsOf = Map.groupBy(rows, ({ buyLink }) => tableOf(buyLink));
    for (const [table, { parts }] of tables) {
      if (!rowsOf.has(table)) {
        parts.show([]);
        tables.delete(table);
      }
    }

    const fresh = [...rowsOf].flatMap(([table, tableRows]) => {
      const shown = tables.get(table);
      const buttons = new Map<HTMLAnchorElement, Button>();
      // A box's row has nothing left to look up once the page's own list shows the same product
      const freshRows = tableRows.filter(({ buyLink, seed }) => {
        const old = shown?.buttons.get(buyLink);
        const parent = buyLink.parentNode;
        const { item, lookup } = seed;
        const same =
          old?.seed.item.storeId === item.storeId &&
          old.seed.item.price === item.price &&
          (old.seed.lookup === null || lookup !== null);

        if (old && same) {
          buttons.set(buyLink, old);
        } else if (parent) {
          const { key, place } = old?.placed ?? { key: nextKey++, place: buttonPlace(buyLink, parent) };
          buttons.set(buyLink, { seed, placed: { key, place, part: <AddToCartButton seed={seed} /> } });
        }

        return !same;
      });

      if (freshRows.length > 0 || buttons.size !== shown?.buttons.size) {
        const parts = shown?.parts ?? partsIn(table);
        parts.show([...buttons.values()].map(({ placed }) => placed));
        tables.set(table, { parts, buttons });
      }

      return freshRows;
    });

    if (fresh.length > 0) {
      updateSeen(fresh);
    }
  };

  update();

  // A replaced list adds many links at once: they're read together, once they're all in
  let waiting = false;
  const updateSoon = (): void => {
    if (waiting) {
      return;
    }
    waiting = true;
    queueMicrotask(() => {
      waiting = false;
      if (!signal.aborted) {
        update();
      }
    });
  };
  // Sorting a table adds its rows again, thousands in a long article, with nothing new to read
  const stopWatchingLinks = mutationObserver.onElementAdded(buyLinks, (link) => {
    if (!read.has(link)) {
      updateSoon();
    }
  });

  // The site switches all of a region's prices in an article at once, so one of each tells of the rest. Every region's is
  // watched, as those hidden both before and after a switch don't change, and no one link need list them all
  const pricePerRegion = new Map([...document.querySelectorAll(regionPrice)].map((price) => [price.className, price]));
  const stopWatchingRegions = [...pricePerRegion.values()].map((price) =>
    mutationObserver.onAttributeChange(price, ['style'], updateSoon)
  );

  // A price page's region dropdown fills its price link again, keeping the link
  const pagePrice = pagePriceLink(document);
  const stopWatchingPrice = pagePrice && mutationObserver.onElementAdded('*', updateSoon, { root: pagePrice });

  signal.addEventListener(
    'abort',
    () => {
      stopWatchingLinks();
      stopWatchingRegions.forEach((stopWatching) => stopWatching());
      stopWatchingPrice?.();
      tables.forEach(({ parts }) => parts.show([]));
    },
    { once: true }
  );
};
