import { oneLine } from '@ta-x-lib';

import {
  completionTime,
  discountBetween,
  figure,
  imageUrl,
  includedFigures,
  type IncludedPart,
  priceText,
  ratingText,
  siteRegion,
  storeProduct
} from './product-fields';

import type { CartItem } from './types';

// A product's price link holds every region's price, by the region's id: "£14.99", or while it's on sale
// "£14.99_£1.49_2027-01-07T09:59:59", its normal price, sale price and when the sale ends. The page's script fills the
// link from it, so on a fetched page the link is empty
const pricesAttribute = 'data-prices-full';

export const pagePriceLink = (page: ParentNode): HTMLAnchorElement | null =>
  page.querySelector<HTMLAnchorElement>(`.price-info a[${pricesAttribute}]`);

type RegionPrice = Pick<CartItem, 'price' | 'oldPrice' | 'discount' | 'saleEnds'>;

const pricesByRegion = (link: Element): Record<string, string> => {
  try {
    return JSON.parse(link.getAttribute(pricesAttribute) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
};

// The time is UTC, though it doesn't say so: the page's own countdown reads it so
const saleEnd = (time: string | undefined): number | null => {
  const ends = Date.parse(time && !/(?:Z|[+-]\d\d:\d\d)$/i.test(time) ? `${time}Z` : (time ?? ''));

  return Number.isNaN(ends) ? null : ends;
};

const asPrice = (text: string | undefined): string | null => {
  const holder = document.createElement('span');
  holder.textContent = text ?? '';

  return priceText(holder);
};

// The price in the user's region, or as the page does, in the first one listed when theirs isn't. Null when it isn't
// sold
const regionPrice = (link: Element): RegionPrice | null => {
  const prices = pricesByRegion(link);
  const [full, sale, time] = (prices[siteRegion()] ?? Object.values(prices)[0] ?? '').split('_');
  const normal = asPrice(full);
  const reduced = asPrice(sale);
  const saleEnds = saleEnd(time);

  if (normal === null) {
    return null;
  }

  return reduced === null || (saleEnds !== null && saleEnds <= Date.now())
    ? { price: normal, oldPrice: null, discount: null, saleEnds: null }
    : { price: reduced, oldPrice: normal, discount: discountBetween(reduced, normal), saleEnds };
};

const readPart = (part: Element): IncludedPart[] => {
  const link = part.querySelector<HTMLAnchorElement>('a[href*="/game/"]');
  const stats = part.querySelector('.stats');

  return link && stats
    ? [
        {
          link,
          image: imageUrl(part.querySelector('img')),
          taScore: figure(stats.querySelector('.ta-emb')?.parentElement),
          achievements: figure(stats.querySelector('.fa-trophy')?.parentElement),
          completionTime: completionTime(stats.querySelector('.time'))
        }
      ]
    : [];
};

const firstImage = (section: Element | null): string | null =>
  [...(section?.querySelectorAll('img') ?? [])].map(imageUrl).find((url) => url !== null) ?? null;

// A game's is the small picture in its included achievements, and a product of several games' its own large one. Either
// has the other when its own is missing. The media section's first image has no address when the product has a trailer
const productImage = (page: ParentNode, severalGames: boolean): string | null => {
  const small = firstImage(page.querySelector('section.games'));
  const large = firstImage(page.querySelector('section.media'));

  return severalGames ? (large ?? small) : (small ?? large);
};

// The product a price or product page (at `url`) sells, on the page itself or a fetched one. Null when it isn't sold
export const readProductPage = (page: ParentNode, url: string): CartItem | null => {
  const link = pagePriceLink(page);
  const product = storeProduct(link);
  const price = link && regionPrice(link);

  if (!product || !price) {
    return null;
  }

  const parts = [...page.querySelectorAll('section.games > div')].flatMap(readPart);
  const rating = ratingText(page.querySelector('.product-details .rating')?.getAttribute('title') ?? '');
  const figures = includedFigures(parts, rating, { dlcCounted: false });

  return {
    storeId: product.id,
    name: oneLine(page.querySelector('.product-details h1')),
    url,
    storeUrl: product.url,
    image: productImage(page, figures.includedGames.length > 0),
    ...price,
    saleEndsExact: price.saleEnds !== null,
    checkedAt: Date.now(),
    ...figures
  };
};
