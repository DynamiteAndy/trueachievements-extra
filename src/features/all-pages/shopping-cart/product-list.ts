import { oneLine, toInt } from '@ta-x-lib';

import {
  completionTime,
  discountBetween,
  endsIn,
  figure,
  imageUrl,
  includedFigures,
  type IncludedPart,
  linkUrl,
  priceText,
  ratingText,
  storeProduct
} from './product-fields';

import type { CartItem } from './types';

export interface ListedProduct {
  buyLink: HTMLAnchorElement;
  item: CartItem;
}

// A product's rows after its first: its publisher and rating, or the games it includes
const rowsBelow = (top: Element): Element[] => {
  const rows: Element[] = [];
  let row = top.nextElementSibling;

  while (row && !row.classList.contains('top-line')) {
    rows.push(row);
    row = row.nextElementSibling;
  }

  return rows;
};

const figuresFrom = (link: HTMLAnchorElement, countCell: Element | null): IncludedPart => ({
  link,
  image: imageUrl(link.closest('.game-row')?.querySelector('img') ?? null),
  achievements: figure(countCell),
  taScore: figure(countCell?.nextElementSibling),
  completionTime: completionTime(countCell?.nextElementSibling?.nextElementSibling)
});

// What the product includes: its own figures when it's one game, else a row for each game and DLC
const partsOf = (top: Element, below: Element[]): IncludedPart[] => {
  const own = top.querySelector<HTMLAnchorElement>('td:not(.title-details) > a[href*="/game/"]');

  if (own) {
    return [figuresFrom(own, own.closest('td'))];
  }

  return below.flatMap((row) => {
    const cell = row.querySelector('td.game-row');
    const link = cell?.querySelector<HTMLAnchorElement>('a[href*="/game/"]');

    return cell && link ? [figuresFrom(link, cell.nextElementSibling)] : [];
  });
};

const readProduct = (top: Element): ListedProduct[] => {
  const buyLink = top.querySelector<HTMLAnchorElement>('a.price');
  const product = storeProduct(buyLink);
  const price = priceText(buyLink?.querySelector('span:not(.old)') ?? null);
  const title = top.querySelector('.title-details a');

  if (!buyLink || !product || price === null || !title) {
    return [];
  }

  const below = rowsBelow(top);
  const oldPrice = priceText(buyLink.querySelector('.old'));
  const rating = ratingText(below.map((row) => oneLine(row.querySelector('.icon-rating'))).join(''));

  return [
    {
      buyLink,
      item: {
        storeId: product.id,
        name: oneLine(title),
        url: linkUrl(title),
        storeUrl: product.url,
        image: imageUrl(top.querySelector('.content-image img')),
        price,
        oldPrice,
        discount: toInt(oneLine(top.querySelector('.discount'))) ?? discountBetween(price, oldPrice),
        saleEnds: endsIn(oneLine(top.querySelector('.sale-ends'))),
        saleEndsExact: false,
        checkedAt: Date.now(),
        ...includedFigures(partsOf(top, below), rating, { dlcCounted: true })
      }
    }
  ];
};

// The products in the sales list or Latest's, on their page or in the answer to a search of them
export const readProductList = (root: ParentNode): ListedProduct[] =>
  [...root.querySelectorAll('.content-list tr.top-line')].flatMap(readProduct);
