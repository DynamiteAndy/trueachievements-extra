import { saleHasEnded } from './cart';
import { isFree, type Price, readPrice } from './product-fields';

import type { CartItem } from './types';

const writePrice = (amount: number, { pattern, decimals, decimalMark, groupMark }: Price): string => {
  const [whole, fraction] = amount.toFixed(decimals).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, groupMark);

  return pattern.replace('{}', fraction ? `${grouped}${decimalMark}${fraction}` : grouped);
};

// Prices added up, a total per currency in the order they come ("£12.47 + €4.99"), never converted. '' for none
const addUp = (prices: Price[]): string => {
  const totals = new Map<string, Price>();
  for (const price of prices) {
    const total = totals.get(price.pattern);
    totals.set(
      price.pattern,
      total
        ? { ...total, amount: total.amount + price.amount, decimals: Math.max(total.decimals, price.decimals) }
        : price
    );
  }

  return [...totals.values()].map((total) => writePrice(total.amount, total)).join(' + ');
};

const readable = (price: Price | null): price is Price => price !== null;

export interface Totals {
  total: string;
  // '' when nothing has an old price
  saved: string;
  // How many items' sales have ended, which neither counts
  ended: number;
}

export const totalsOf = (items: CartItem[], now: number): Totals => {
  const counted = items.filter((item) => !saleHasEnded(item, now));

  return {
    total: addUp(counted.map(({ price }) => readPrice(price)).filter(readable)),
    saved: addUp(
      counted
        .map(({ price, oldPrice }) => {
          const before = oldPrice === null ? null : readPrice(oldPrice);
          const now = before && isFree(price) ? { ...before, amount: 0 } : readPrice(price);

          return now && before?.pattern === now.pattern && before.amount > now.amount
            ? { ...before, amount: before.amount - now.amount, decimals: Math.max(before.decimals, now.decimals) }
            : null;
        })
        .filter(readable)
    ),
    ended: items.length - counted.length
  };
};
