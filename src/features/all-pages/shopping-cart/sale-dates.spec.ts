import { saleEndsText, staleText } from './sale-dates';
import { cartItem, daysFrom } from './shopping-cart.spec-helpers';

describe('all-pages/shopping-cart/sale-dates', () => {
  const now = Date.now();
  const text = (days: number | null, saleEndsExact: boolean) =>
    saleEndsText(cartItem(now, { saleEnds: days === null ? null : daysFrom(now, days), saleEndsExact }), now);

  test.each([
    { days: 10, expected: 'Ends in 10 days' },
    // Read this morning as "10 days", or a moment ago
    { days: 9.7, expected: 'Ends in 10 days' },
    { days: 1.2, expected: 'Ends today or tomorrow' },
    { days: 0, expected: 'Ends today or tomorrow' },
    // The day it can be out by
    { days: -0.5, expected: 'Ends today or tomorrow' },
    { days: -2.5, expected: 'Ended 2 days ago' }
  ])('should say "$expected" for a date worked out as $days days away', ({ days, expected }) => {
    expect(text(days, false)).toBe(expected);
  });

  test.each([
    { days: 2.9, expected: 'Ends in 2 days' },
    { days: 1.5, expected: 'Ends in 1 day' },
    { days: 0.5, expected: 'Ends in 12 hours' },
    { days: 0.01, expected: 'Ends in less than an hour' },
    { days: -0.5, expected: 'Ended today' },
    { days: -1.5, expected: 'Ended 1 day ago' }
  ])('should say "$expected" for an exact date $days days away', ({ days, expected }) => {
    expect(text(days, true)).toBe(expected);
  });

  test("should say when the end isn't known", () => {
    expect(text(null, false)).toBe('End date not known');
  });

  test.each([
    { days: 6.9, expected: null },
    { days: 7, expected: 'Checked 7 days ago' },
    { days: 8.5, expected: 'Checked 8 days ago' }
  ])('should give $expected for an item checked $days days ago', ({ days, expected }) => {
    expect(staleText(cartItem(now, { checkedAt: daysFrom(now, -days) }), now)).toBe(expected);
  });
});
