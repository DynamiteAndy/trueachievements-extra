import { counted, durationMs } from '@ta-x-lib';

import { saleHasEnded } from './cart';

import type { CartItem } from './types';

const hour = durationMs({ value: 1, period: 'hours' });
const day = durationMs({ value: 1, period: 'days' });

// How long an item can go unchecked before its row says so
const STALE_DAYS = 7;

// When an item's sale ends, or ended. A date worked out from "10 days" can be a day out, so it's rounded and never
// given in hours
export const saleEndsText = (item: CartItem, now: number): string => {
  const { saleEnds, saleEndsExact } = item;
  if (saleEnds === null) {
    return 'End date not known';
  }

  const left = saleEnds - now;
  if (saleHasEnded(item, now)) {
    const days = Math.floor(-left / day);
    return days > 0 ? `Ended ${counted(days, 'day')} ago` : 'Ended today';
  }

  if (!saleEndsExact) {
    const days = Math.round(left / day);
    return days > 1 ? `Ends in ${counted(days, 'day')}` : 'Ends today or tomorrow';
  }

  if (left < hour) {
    return 'Ends in less than an hour';
  }
  return `Ends in ${left < day ? counted(Math.floor(left / hour), 'hour') : counted(Math.floor(left / day), 'day')}`;
};

// "Checked 8 days ago" for an item not checked for too long, else null
export const staleText = ({ checkedAt }: CartItem, now: number): string | null => {
  const days = Math.floor((now - checkedAt) / day);

  return days >= STALE_DAYS ? `Checked ${counted(days, 'day')} ago` : null;
};
