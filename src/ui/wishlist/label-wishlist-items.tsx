import { mutationObserver, partsRoot, type PartsRoot, type PlacedPart, portalPlace, signedInGamer } from '@ta-x-page';
import { storeId } from '@ta-x-site';
import { whileSetting, type Setting } from '@ta-x-storage';

import { wishlistOnSale, type WishlistProducts } from './wishlist';
import { WishlistPill, type WishlistPillProps } from './WishlistPill';

interface WishlistLabels {
  // Whether to label the wishlisted items, and with them the products containing one
  highlight: Setting<boolean>;
  highlightContaining: Setting<boolean>;
  // Looks up the gamer's wishlist, by their page: what's on sale from it unless given
  lookUp?: (gamerPage: string) => Promise<WishlistProducts>;
  // The page's rows, and in one the name its label goes after
  rows: string;
  name: string;
  // What the label goes after instead of the name, for the rows that have it
  badgeOf?: (row: Element) => Element | null;
  // Where the site replaces its rows without loading the page: what each new list of them comes in
  replacedList?: string;
  // What shows the labels of a table, or of a list that isn't in one: a root of their own unless given
  partsIn?: (list: Element) => PartsRoot;
}

// Matched by store id, never by game link: a sale's edition and bundle rows link only their base game's page
const kindOf = (
  row: Element,
  wishlist: WishlistProducts,
  withContaining: boolean
): WishlistPillProps['kind'] | null => {
  const ids = [...row.querySelectorAll('a')].map(storeId).filter((id) => id !== null);

  if (ids.some((id) => wishlist.items.has(id))) {
    return 'item';
  }

  return withContaining && ids.some((id) => wishlist.containing.has(id)) ? 'containing' : null;
};

// Labels each sale row whose product is on the gamer's wishlist (and, with the second setting, each product containing
// one), and the rows of each list the site puts in their place, from the wishlist already looked up; returns what takes
// the labels away. Turned off while the wishlist is looked up, it labels nothing
const labelRows = async (
  {
    highlightContaining,
    lookUp = wishlistOnSale,
    rows,
    name: nameLink,
    badgeOf,
    replacedList,
    partsIn = partsRoot
  }: WishlistLabels,
  aborted: AbortSignal
): Promise<(() => void) | undefined> => {
  const gamer = await signedInGamer();
  const wishlist = gamer ? await lookUp(gamer.gamerPage) : null;

  if (!wishlist || aborted.aborted) {
    return undefined;
  }

  const withContaining = highlightContaining.peek();
  const shown: PartsRoot[] = [];
  const takeAllAway = (): void => shown.splice(0).forEach((parts) => parts.show([]));

  const label = (): void => {
    // The labels of a list the site has replaced went with it, but are still mounted
    takeAllAway();

    const labelsOf = new Map<Element, PlacedPart[]>();
    for (const row of document.querySelectorAll(rows)) {
      const kind = kindOf(row, wishlist, withContaining);
      // The site's ad rows have no link
      const name = row.querySelector(nameLink);

      const before = name && (badgeOf?.(row) ?? name);

      if (kind && before?.parentNode) {
        const list = row.closest('table') ?? document.body;
        const labels = labelsOf.get(list) ?? [];
        labels.push({
          key: labels.length,
          part: <WishlistPill kind={kind} />,
          place: portalPlace(before.parentNode, before.nextSibling)
        });
        labelsOf.set(list, labels);
      }
    }

    for (const [list, labels] of labelsOf) {
      const parts = partsIn(list);
      parts.show(labels);
      shown.push(parts);
    }
  };

  label();
  const stopWatching = replacedList ? mutationObserver.onElementAdded(replacedList, label) : undefined;

  return () => {
    stopWatching?.();
    takeAllAway();
  };
};

// While the first setting is on, live: turned off, the labels go; the second setting changed labels the rows afresh. The
// feature starts it once its rows are parsed. Returns the stop
export const labelWishlistItems = (labels: WishlistLabels): (() => void) =>
  whileSetting(
    [labels.highlight, labels.highlightContaining],
    () => {
      // Both read every time, so changing the second while on labels afresh; only the first decides whether it's on
      const [on] = [labels.highlight.value, labels.highlightContaining.value];

      return on;
    },
    (aborted) => labelRows(labels, aborted)
  );
