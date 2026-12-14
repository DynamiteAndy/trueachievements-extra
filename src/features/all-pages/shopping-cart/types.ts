export interface GameStats {
  taScore: number | null;
  achievements: number | null;
  // The game's achievements page, on this site
  achievementsUrl: string | null;
  // The sales list's count leaves out title updates, though its TA score includes them
  baseGameOnly: boolean;
  // As the site shows it, "2-3 hrs"
  completionTime: string | null;
  // As the site shows it, "2.7"
  rating: string | null;
}

export interface IncludedGame extends GameStats {
  name: string;
  url: string;
  // The small picture the site has beside it
  image: string | null;
}

export interface CartItem {
  // The Xbox store's id, uppercase: what identifies an item
  storeId: string;
  name: string;
  // Its page on this site, or null when none is known
  url: string | null;
  // Its page on the Xbox store
  storeUrl: string;
  image: string | null;
  // As shown, with its currency: "£5.99"
  price: string;
  oldPrice: string | null;
  // A whole percentage, 60
  discount: number | null;
  // When the sale ends (epoch ms), or null when not known
  saleEnds: number | null;
  // False when worked out from "10 days", so up to a day out
  saleEndsExact: boolean;
  // When its details were last read (epoch ms)
  checkedAt: number;
  // Null for a product of several games, whose games are in includedGames
  stats: GameStats | null;
  includedGames: IncludedGame[];
}

// Where to read what a row doesn't show
export type CartLookup =
  // The item's own price or product page: one request
  | { kind: 'page'; url: string }
  // The sales list's search: the first term, then the second only if the first misses
  | { kind: 'sales-search'; terms: [string] | [string, string] };

export interface CartSeed {
  item: CartItem;
  // Null when the row already shows everything needed
  lookup: CartLookup | null;
  // For an article's row, whose price is as old as the article: what a lookup read is newer, even one kept earlier
  datedPrice?: true;
}

export interface BuyRow {
  // The site's blue price link: the add button goes beside it
  buyLink: HTMLAnchorElement;
  seed: CartSeed;
}

export type LookupState = 'idle' | 'looking' | 'failed';

// Whether an item can be read again: now, not until a check is done and a minute old, or never
export type RefreshState = 'ready' | 'waiting' | 'none';
