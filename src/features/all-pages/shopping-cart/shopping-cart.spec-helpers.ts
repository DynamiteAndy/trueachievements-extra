import type { CartItem, GameStats } from './types';

const DAY = 86_400_000;
const gamePicture = '/images/placeholder/thumb-ta.svg';

// A moment for specs and stories to work out dates from
export const daysFrom = (now: number, days: number): number => now + days * DAY;

export const stats = (values: Partial<GameStats> = {}): GameStats => ({
  taScore: 4653,
  achievements: 48,
  achievementsUrl: '/game/Gears-of-War-4/achievements',
  baseGameOnly: false,
  completionTime: '80-100 hrs',
  rating: '4.4',
  ...values
});

// An item on sale, checked just now and with everything known, but for what's given
export const cartItem = (now: number, values: Partial<CartItem> = {}): CartItem => ({
  storeId: '9NKX70BBCDRN',
  name: 'Gears of War 4',
  url: '/game/Gears-of-War-4/achievements',
  storeUrl: 'https://www.xbox.com/games/store/_/9NKX70BBCDRN',
  image: gamePicture,
  price: '£21.99',
  oldPrice: '£54.99',
  discount: 60,
  saleEnds: daysFrom(now, 10),
  saleEndsExact: false,
  checkedAt: now,
  stats: stats(),
  includedGames: [],
  ...values
});

// A product of three games, one of which is the item above
export const bundle = (now: number, values: Partial<CartItem> = {}): CartItem =>
  cartItem(now, {
    storeId: '9P1234567890',
    name: 'Gears of War Bundle',
    url: null,
    storeUrl: 'https://www.xbox.com/games/store/_/9P1234567890',
    price: '£29.99',
    oldPrice: '£99.99',
    discount: 70,
    stats: null,
    includedGames: [
      { name: 'Gears of War 4', url: '/game/Gears-of-War-4/achievements', image: gamePicture, ...stats() },
      {
        name: 'Gears of War 3',
        url: '/game/Gears-of-War-3/achievements',
        image: gamePicture,
        ...stats({ taScore: 3890 })
      },
      {
        name: 'Gears of War',
        url: '/game/Gears-of-War/achievements',
        image: gamePicture,
        ...stats({ taScore: 1874, achievements: 41, completionTime: null })
      }
    ],
    ...values
  });
