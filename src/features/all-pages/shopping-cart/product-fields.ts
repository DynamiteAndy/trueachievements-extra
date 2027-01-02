import { durationMs, fromNow, oneLine, toInt } from '@ta-x-lib';
import { GamesRegex, getCookie, onHost, ProductRegex, readStoreLink, siteUrl } from '@ta-x-site';

import type { CartItem, GameStats, IncludedGame } from './types';

// The small pieces every reader of a buyable product shares: the store link, prices, dates and a game's figures

const siteHost = 'trueachievements.com';

const isWeb = ({ protocol }: URL): boolean => /^https?:$/.test(protocol);

// A web address, made absolute whichever page it was read from (a fetched one has no address). Null for any other kind,
// such as javascript:, which would run as a script when its link was pressed
const webAddress = (href: string | null | undefined): URL | null => {
  const url = href && URL.canParse(href, siteUrl) ? new URL(href, siteUrl) : null;

  return url && isWeb(url) ? url : null;
};

// A link to a page of the site's
export const linkUrl = (link: Element | null): string | null => {
  const url = webAddress(link?.getAttribute('href'));

  return url && onHost(url.hostname, siteHost) ? url.href : null;
};

// A picture, on the site or the store's own image host
export const imageUrl = (image: Element | null): string | null =>
  webAddress(image?.getAttribute('src') || image?.getAttribute('data-src'))?.href ?? null;

// Some Windows games are sold on the Microsoft Store: its app pages (/detail/9N87RTWZDTJ1), and the older addresses the
// site's price pages have for them (/en-gb/p/Call-of-Duty-Black-Ops-2010/9N87RTWZDTJ1). Its hardware's have /d/ for /p/
const appsHost = 'apps.microsoft.com';

const isStore = ({ hostname, pathname }: URL): boolean =>
  onHost(hostname, 'xbox.com') ||
  onHost(hostname, appsHost) ||
  (onHost(hostname, 'microsoft.com') && /^(?:\/[a-z]{2}-[a-z]{2})?\/p\//i.test(pathname));

// What a buy link sells: its id, and its address on the store. Null for any other link, and for one to another shop
// (Latest's sidebar sells hardware on www.microsoft.com)
export const storeProduct = (link: Element | null): { id: string; url: string } | null => {
  const read = readStoreLink(link);
  const ours = read && isWeb(read.link) && onHost(read.link.hostname, siteHost);

  return ours && isWeb(read.store) && isStore(read.store) ? { id: read.id, url: read.url } : null;
};

// The store's name for a product, as its address has it: the part before the id (A-World-of-Keflings). Empty for an
// app page, whose address has no name (/detail/9N87RTWZDTJ1), and as written when it can't be decoded (a stray %)
export const storeSlug = ({ id, url }: { id: string; url: string }): string => {
  const { hostname, pathname } = new URL(url);
  const parts = pathname.split('/');

  if (onHost(hostname, appsHost)) {
    return '';
  }

  const name = parts[parts.findLastIndex((part) => part.toUpperCase() === id) - 1] ?? '';

  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
};

const regionCookie = 'ContentRecordRegionID';

// The region the site shows prices for, by the id its lists and price data use (2 is the United Kingdom). It sets the
// cookie on the first visit
export const siteRegion = (): string => getCookie(regionCookie) ?? '1';

// Whether a region is saved, by the user's choice or from where they are. The site's script reads 0 as none
export const hasChosenRegion = (): boolean => Number(getCookie(regionCookie)) > 0;

// Whether the region saved is 0, the site's "All regions": no one price is then the user's, so the cart offers none
export const isEveryRegion = (): boolean => getCookie(regionCookie) === '0';

// A price as shown: "£5.99", "R$33.91" or "Free"
export const priceText = (element: Pick<Node, 'textContent'> | null): string | null => {
  const text = oneLine(element);

  return /\d|^free$/i.test(text) ? text : null;
};

// An amount shown without its currency ("34.99"), written as `price` is ("£17.49")
export const pricedLike = (price: string, shown: string | null): string | null =>
  shown !== null && /\d/.test(price) ? price.replace(/\d[\d.,]*/, shown) : null;

export const isFree = (price: string): boolean => /^free$/i.test(price);

// A price as the store shows it, taken apart: its amount, and how to write another in the same currency
export interface Price {
  amount: number;
  // The price with its number taken out ("£{}", "{} €"), which tells the currencies apart
  pattern: string;
  decimals: number;
  decimalMark: string;
  groupMark: string;
}

// The number in a price, its groups and decimals included
const number = /\d(?:[\d.,'\u00a0\u202f ]*\d)?/;
// One or two digits after a last mark are decimals; three are a group ("¥1,200")
const decimalPart = /([.,])(\d{1,2})$/;

export const readPrice = (price: string): Price | null => {
  const written = number.exec(price)?.[0];
  if (!written) {
    return null;
  }

  const [, decimalMark = '', decimals = ''] = decimalPart.exec(written) ?? [];
  const whole = decimals ? written.slice(0, -decimals.length - 1) : written;

  return {
    amount: Number(`${whole.replace(/\D/g, '')}.${decimals || 0}`),
    pattern: price.trim().replace(written, '{}'),
    decimals: decimals.length,
    decimalMark: decimalMark || '.',
    groupMark: /\D/.exec(whole)?.[0] ?? (decimalMark === ',' ? '.' : ',')
  };
};

const amount = (price: string): number => (isFree(price) ? 0 : (readPrice(price)?.amount ?? 0));

// What's in a price besides its amount: "£", "R$"
const currency = (price: string): string => price.replace(/[\d.,\s]/g, '');

export const sameCurrency = (a: string, b: string): boolean => isFree(a) || isFree(b) || currency(a) === currency(b);

export const discountBetween = (price: string, oldPrice: string | null): number | null => {
  const old = oldPrice === null ? 0 : amount(oldPrice);

  return old > 0 && amount(price) < old ? Math.round((1 - amount(price) / old) * 100) : null;
};

// When a sale ends, from the time left as the sales list has it ("10 days"), which is rounded up
export const endsIn = (text: string): number | null => {
  const [, value, unit] = /(\d+)\s*(day|hour|min)/i.exec(text) ?? [];
  const period = { day: 'days', hour: 'hours', min: 'minutes' } as const;

  return value && unit
    ? fromNow({ value: Number(value), period: period[unit.toLowerCase() as keyof typeof period] }).getTime()
    : null;
};

// How far out a sale's end can be when it's worked out from "10 days"
export const inexactEndMs = durationMs({ value: 1, period: 'days' });

// "60-80 hours" on a product's page is "60-80 hrs" in the lists
export const completionTime = (element: Element | null | undefined): string | null =>
  oneLine(element).replace(/hours/i, 'hrs').replace(/hour/i, 'hr') || null;

// One decimal, as the lists show it. A product with no votes has none
export const ratingText = (text: string): string | null => {
  const [value] = /\d+(?:\.\d+)?/.exec(text) ?? [];

  return value && Number(value) > 0 ? (Math.round(Number(value) * 10) / 10).toFixed(1) : null;
};

export const isProductPage = (url: string | null): boolean => url !== null && ProductRegex.Test.productUrl(url);
export const isPricePage = (url: string | null): boolean => url !== null && GamesRegex.Test.priceUrl(url);

// A game or DLC a product includes, with its figures as the page lists them
export interface IncludedPart {
  link: HTMLAnchorElement;
  image: string | null;
  taScore: number | null;
  achievements: number | null;
  completionTime: string | null;
}

const sum = (values: (number | null)[]): number | null => {
  const known = values.filter((value) => value !== null);

  return known.length > 0 ? known.reduce((total, value) => total + value, 0) : null;
};

const pathOf = (link: Element): string => new URL(linkUrl(link) ?? siteUrl).pathname;
// /game/<slug>/dlc/<name> for a DLC, /game/<slug>/dlc for a game's title updates
const isDlc = ({ link }: IncludedPart): boolean => /^\/game\/[^/]+\/dlc(?:\/|$)/i.test(pathOf(link));
const gameOf = ({ link }: IncludedPart): string => (/^\/game\/([^/]+)/i.exec(pathOf(link))?.[1] ?? '').toLowerCase();

// The figures of one game's parts: the game and its DLC, or its DLC alone. `dlcCounted` when the game's own TA score
// already includes its DLC and title updates, as the lists' does
const gameFigures = (parts: IncludedPart[], dlcCounted: boolean): IncludedGame => {
  const game = parts.find((part) => !isDlc(part));
  const main = game ?? parts[0];
  const slug = /^\/game\/[^/]+/i.exec(pathOf(main.link))?.[0] ?? '';
  const counted = game && dlcCounted ? [game] : parts;

  return {
    name: oneLine(main.link),
    url: `${siteUrl}${game ? slug : pathOf(main.link)}`,
    image: main.image,
    taScore: sum(counted.map(({ taScore }) => taScore)),
    achievements: sum(counted.map(({ achievements }) => achievements)),
    achievementsUrl: `${siteUrl}${game ? `${slug}/achievements` : pathOf(main.link)}`,
    baseGameOnly: game !== undefined && dlcCounted,
    completionTime: main.completionTime,
    rating: null
  };
};

// What a product includes, as a basket item holds it: one game's figures as its stats (its DLC part of them), or each
// game's when there are several
export const includedFigures = (
  parts: IncludedPart[],
  rating: string | null,
  { dlcCounted }: { dlcCounted: boolean }
): Pick<CartItem, 'stats' | 'includedGames'> => {
  const games = [...Map.groupBy(parts, gameOf).values()].map((group) => gameFigures(group, dlcCounted));

  if (games.length > 1) {
    return { stats: null, includedGames: games };
  }

  if (games.length === 0) {
    return { stats: rating === null ? null : { ...noFigures, rating }, includedGames: [] };
  }

  const [{ name: _name, url: _url, image: _image, ...stats }] = games;

  return { stats: { ...stats, rating }, includedGames: [] };
};

const noFigures: GameStats = {
  taScore: null,
  achievements: null,
  achievementsUrl: null,
  baseGameOnly: false,
  completionTime: null,
  rating: null
};

export const figure = (element: Element | null | undefined): number | null => toInt(oneLine(element));
