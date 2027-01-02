import { computed, type ReadonlySignal, signal } from '@preact/signals';
import { durationMs, logger } from '@ta-x-lib';
import { stored } from '@ta-x-storage';

import { saleTables } from '../../news/sales';

import { lookUp } from './lookup';
import { mergeDetails, mergeGameOnly, mergeOlderDetails, saleHasEnded } from './merge-details';
import { isEveryRegion, isPricePage, isProductPage } from './product-fields';

import type { BuyRow, CartItem, CartLookup, CartSeed, LookupState, RefreshState } from './types';

export { saleHasEnded };

// The basket: what the user added, kept until they remove it. Each change starts from the stored basket rather than
// this page's copy, as another tab may have changed it

interface Entry {
  item: CartItem;
  // Where to read what its row didn't show, until its own page is known
  lookup: CartLookup | null;
  // When it was last queued to be looked up, until that's done
  waitingSince: number | null;
  failed: boolean;
  // When a lookup of it last finished, whether or not it found the item or failed
  triedAt: number | null;
}

const basket = stored<Entry[]>('shoppingCart', []);
const entries = signal<Entry[]>([]);
// The items this tab is looking up
const looking = signal<ReadonlySet<string>>(new Set());

const readBasket = (): void => {
  entries.value = basket.get();
};

// Whether the cart's setting is on. A lookup it was turned off during saves nothing
let following = false;

// Reads the stored basket and follows the other pages' changes to it, while the cart's setting is on. Returns the stop.
// Back can show a page as it was left, with the basket as it was then, and a change there would undo the later ones. The
// cart is on every page, so one that loaded again would lose what's typed on it
export const followCart = (): (() => void) => {
  following = true;
  const stopOnReturn = basket.followOnReturn(readBasket);
  const listener = GM_addValueChangeListener(basket.key, readBasket);
  readBasket();

  return () => {
    following = false;
    stopOnReturn();
    GM_removeValueChangeListener(listener);
  };
};

// The basket as a new page has it, looking nothing up (for the specs)
export const reloadCart = (): void => {
  readBasket();
  looking.value = new Set();
};

// Saves only a basket with an entry added, removed or replaced
const change = (update: (current: Entry[]) => Entry[]): void => {
  const current = basket.get();
  const next = update(current);

  if (next.length !== current.length || next.some((entry, index) => entry !== current[index])) {
    basket.set(next);
  }

  entries.value = next;
};

const changeEntry = (storeId: string, update: (entry: Entry) => Entry): void =>
  change((current) => current.map((entry) => (entry.item.storeId === storeId ? update(entry) : entry)));

const entryOf = (storeId: string, all: Entry[] = entries.value): Entry | undefined =>
  all.find(({ item }) => item.storeId === storeId);

export const cartItems: ReadonlySignal<CartItem[]> = computed(() => entries.value.map(({ item }) => item));

const cartIds = computed(() => new Set(entries.value.map(({ item }) => item.storeId)));

export const inCart = (storeId: string): boolean => cartIds.value.has(storeId);

const setLooking = (storeId: string, on: boolean): void => {
  const next = new Set(looking.peek());

  if (on) {
    next.add(storeId);
  } else {
    next.delete(storeId);
  }

  looking.value = next;
};

// How long another tab's lookup is taken to be still going. One left waiting longer was cut short by its tab closing, as
// was one that seems still to come: the computer's clock has been put back since
const otherTabMs = durationMs({ value: 1, period: 'minutes' });

export const lookupState = (storeId: string): LookupState => {
  const entry = entryOf(storeId);

  if (looking.value.has(storeId)) {
    return 'looking';
  }

  if (entry?.failed) {
    return 'failed';
  }

  if (!entry || entry.waitingSince === null) {
    return 'idle';
  }

  return Math.abs(Date.now() - entry.waitingSince) < otherTabMs ? 'looking' : 'failed';
};

const settled = { waitingSince: null, failed: false } as const;

// Takes up what a lookup read, in every basket item it covers. One lookup can cover several: a search finds every
// edition of a game. The item's own price is replaced by any answer when newest is set, whatever the times say: the
// computer's clock may have been put back since it was added
const applyDetails = (storeId: string, products: CartItem[], newest: boolean): void =>
  change((current) =>
    current.map((entry) => {
      const { item } = entry;
      const own = item.storeId === storeId;
      const triedAt = own ? Date.now() : entry.triedAt;
      const read = products.find((product) => product.storeId === item.storeId);

      if (read && (own || read.checkedAt > item.checkedAt)) {
        const merge = read.checkedAt < item.checkedAt && !newest ? mergeOlderDetails : mergeDetails;

        return { ...entry, ...settled, triedAt, item: merge(item, read) };
      }

      if (!own) {
        return entry;
      }

      const page = products.find(({ url }) => isPricePage(url));

      return { ...entry, ...settled, triedAt, item: page ? mergeGameOnly(item, page) : item };
    })
  );

// The item is saved as waiting before this, along with whatever else changed
const lookUpItem = async (
  storeId: string,
  lookup: CartLookup,
  { fresh = false, datedPrice = false }: { fresh?: boolean; datedPrice?: boolean }
): Promise<void> => {
  if (looking.peek().has(storeId)) {
    return;
  }

  setLooking(storeId, true);

  try {
    const products = await lookUp(lookup, storeId, {
      fresh,
      // Not once the cart is off, every region is chosen or it's been removed, or an earlier lookup or a page the user
      // opened covered it
      stillWanted: () =>
        following && !isEveryRegion() && typeof entryOf(storeId, basket.get())?.waitingSince === 'number'
    });

    if (products && following) {
      applyDetails(storeId, products, fresh || datedPrice);
    }
  } catch (error) {
    logger.debug('ShoppingCart', `Couldn't look up ${storeId}`, error);

    if (following) {
      changeEntry(storeId, (entry) => ({ ...entry, waitingSince: null, failed: true, triedAt: Date.now() }));
    }
  } finally {
    setLooking(storeId, false);
  }
};

// Adds at once, then queues the lookup
export const addToCart = ({ item, lookup, datedPrice }: CartSeed): void => {
  if (entryOf(item.storeId, basket.get())) {
    return;
  }

  change((current) => [
    ...current,
    { item, lookup, waitingSince: lookup ? Date.now() : null, failed: false, triedAt: null }
  ]);

  if (lookup) {
    void lookUpItem(item.storeId, lookup, { datedPrice });
  }
};

export const removeFromCart = (storeId: string): void =>
  change((current) => current.filter(({ item }) => item.storeId !== storeId));

export const clearCart = (): void => change(() => []);

// The item's own page once it's known, as that's one request. A game's price page may sell another edition, so it's only
// for an item with no other lookup, such as one added on that page. None with every region chosen, as it would be priced
// for a region that isn't the user's
const refreshLookup = ({ item: { url }, lookup }: Entry): CartLookup | null => {
  if (isEveryRegion()) {
    return null;
  }

  if (url === null) {
    return lookup;
  }

  const page: CartLookup = { kind: 'page', url };

  return isProductPage(url) ? page : (lookup ?? (isPricePage(url) ? page : null));
};

const recentMs = durationMs({ value: 1, period: 'minutes' });

// What the refresh button shows and what pressing it does both go by this. A check still to come was noted before the
// computer's clock was put back
export const refreshStateOf = (storeId: string): RefreshState => {
  const entry = entryOf(storeId);

  if (!entry || !refreshLookup(entry)) {
    return 'none';
  }

  const checkedAt = Math.max(entry.item.checkedAt, entry.triedAt ?? 0);
  const recent = Math.abs(Date.now() - checkedAt) < recentMs;

  return recent || lookupState(storeId) === 'looking' ? 'waiting' : 'ready';
};

// Skips the cache
export const refreshItem = (storeId: string): void => {
  const entry = entryOf(storeId, basket.get());
  const lookup = entry && refreshLookup(entry);

  if (lookup && refreshStateOf(storeId) === 'ready') {
    changeEntry(storeId, (current) => ({ ...current, waitingSince: Date.now(), failed: false }));
    void lookUpItem(storeId, lookup, { fresh: true });
  }
};

// How old an item's check may grow before seeing it unchanged is worth saving
const recheckMs = durationMs({ value: 1, period: 'hours' });

const sameDetails = (a: Entry, b: Entry): boolean =>
  JSON.stringify({ ...a, item: { ...a.item, checkedAt: 0 } }) ===
  JSON.stringify({ ...b, item: { ...b.item, checkedAt: 0 } });

// Brings basket items up to date with the rows the page shows. Not an article's, whose prices are as old as the article
export const updateSeen = (rows: BuyRow[]): void => {
  const seen = new Map(
    rows.filter(({ buyLink }) => !buyLink.closest(saleTables)).map(({ seed }) => [seed.item.storeId, seed])
  );

  change((current) =>
    current.map((entry) => {
      const seed = seen.get(entry.item.storeId);

      if (!seed) {
        return entry;
      }

      const updated = {
        ...entry,
        // A row that shows everything saves the lookup
        ...(seed.lookup === null ? settled : {}),
        item: mergeDetails(entry.item, seed.item)
      };
      const old = updated.item.checkedAt - entry.item.checkedAt >= recheckMs;

      return old || !sameDetails(updated, entry) ? updated : entry;
    })
  );
};
