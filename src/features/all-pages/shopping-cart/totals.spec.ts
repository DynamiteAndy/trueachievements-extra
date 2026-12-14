import { readPrice } from './product-fields';
import { bundle, cartItem, daysFrom } from './shopping-cart.spec-helpers';
import { totalsOf } from './totals';

describe('all-pages/shopping-cart/totals', () => {
  const now = Date.now();
  const priced = (price: string, oldPrice: string | null = null) =>
    cartItem(now, { storeId: `${price}${oldPrice}`, price, oldPrice });

  test.each([
    { price: '£5.99', amount: 5.99, pattern: '£{}' },
    { price: '4,99 €', amount: 4.99, pattern: '{} €' },
    { price: '$1,299.50', amount: 1299.5, pattern: '${}' },
    { price: 'R$ 1.234,56', amount: 1234.56, pattern: 'R$ {}' },
    { price: '¥1,200', amount: 1200, pattern: '¥{}' },
    { price: '1\u00a0299,00 kr', amount: 1299, pattern: '{} kr' }
  ])('should read $price', ({ price, amount, pattern }) => {
    expect(readPrice(price)).toMatchObject({ amount, pattern });
  });

  test('should read no price from one without a number', () => {
    expect(readPrice('Free')).toBeNull();
  });

  test('should add up the prices, and what they save on their old ones', () => {
    expect(totalsOf([priced('£5.99', '£14.99'), priced('£6.48', '£10.00'), priced('£0.10')], now)).toEqual({
      total: '£12.57',
      saved: '£12.52',
      ended: 0
    });
  });

  test('should save the whole old price of an item free in a sale', () => {
    expect(totalsOf([priced('Free', '£9.99'), priced('£5.99', '£14.99'), priced('Free')], now)).toEqual({
      total: '£5.99',
      saved: '£18.99',
      ended: 0
    });
  });

  test('should give each currency its own total, as its prices are written', () => {
    const items = [priced('£12.47', '£20.00'), priced('4,99 €', '1.009,99 €'), priced('¥900'), priced('¥1,200')];

    expect(totalsOf(items, now)).toMatchObject({ total: '£12.47 + 4,99 € + ¥2,100', saved: '£7.53 + 1.005,00 €' });
  });

  test('should group the thousands of a total whose prices have none', () => {
    expect(totalsOf([priced('$600.50'), priced('$600.25')], now).total).toBe('$1,200.75');
  });

  test('should leave out ended items, saying how many', () => {
    const ended = cartItem(now, { storeId: 'ENDED', saleEnds: daysFrom(now, -3) });

    expect(totalsOf([priced('£5.99'), ended], now)).toEqual({ total: '£5.99', saved: '', ended: 1 });
  });

  test("should count a product's own price, not its games'", () => {
    expect(totalsOf([bundle(now)], now).total).toBe('£29.99');
  });
});
