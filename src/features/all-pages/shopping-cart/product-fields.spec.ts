import { useFakeTimers } from '@ta-x-test';

import { discountBetween, endsIn, imageUrl, linkUrl, storeProduct } from './product-fields';

describe('all-pages/shopping-cart/product-fields', () => {
  const now = Date.UTC(2026, 11, 28, 12);
  const minute = 60_000;

  test.each([
    { text: '10 days', expected: now + 10 * 24 * 60 * minute },
    { text: '1 day', expected: now + 24 * 60 * minute },
    { text: '14 hours', expected: now + 14 * 60 * minute },
    { text: '30 minutes', expected: now + 30 * minute },
    { text: 'Soon', expected: null }
  ])('should work out when a sale with "$text" left ends', ({ text, expected }) => {
    useFakeTimers({ toFake: ['Date'], now });

    expect(endsIn(text)).toBe(expected);
  });

  test.each([
    { price: '£5.5', oldPrice: '£11.00', expected: 50 },
    { price: '£5.50', oldPrice: '£11', expected: 50 },
    { price: '1.234,50 €', oldPrice: '2.469,00 €', expected: 50 },
    { price: '¥1,200', oldPrice: '¥2,400', expected: 50 },
    { price: 'Free', oldPrice: '£9.99', expected: 100 },
    { price: '£9.99', oldPrice: '£9.99', expected: null },
    { price: '£9.99', oldPrice: null, expected: null }
  ])('should work out the discount from $oldPrice to $price', ({ price, oldPrice, expected }) => {
    expect(discountBetween(price, oldPrice)).toBe(expected);
  });

  const site = 'https://www.trueachievements.com';
  const elementWith = (tag: 'a' | 'img', name: string, value: string): Element => {
    const element = document.createElement(tag);
    element.setAttribute(name, value);

    return element;
  };

  test.each([
    { href: '/game/TUNIC/price', expected: `${site}/game/TUNIC/price` },
    { href: `${site}/game/TUNIC/price`, expected: `${site}/game/TUNIC/price` },
    { href: 'javascript:alert(1)', expected: null },
    { href: ' java\nscript:alert(1)', expected: null },
    { href: 'javascript://www.trueachievements.com/%0aalert(1)', expected: null },
    { href: 'data:text/html,hello', expected: null },
    { href: '//example.com/game/TUNIC/price', expected: null },
    { href: 'https://trueachievements.com.example.com/game/TUNIC', expected: null }
  ])("should take only the site's own web addresses as a product's page: $href", ({ href, expected }) => {
    expect(linkUrl(elementWith('a', 'href', href))).toBe(expected);
  });

  test.each([
    { src: '/imagestore/0000000001.jpg', expected: `${site}/imagestore/0000000001.jpg` },
    {
      src: 'https://store-images.s-microsoft.com/image/apps.1',
      expected: 'https://store-images.s-microsoft.com/image/apps.1'
    },
    { src: 'javascript:alert(1)', expected: null },
    { src: 'data:image/svg+xml,<svg/>', expected: null }
  ])('should take only a web address as a picture: $src', ({ src, expected }) => {
    expect(imageUrl(elementWith('img', 'src', src))).toBe(expected);
  });

  const id = '9NLRT31Z4RWM';
  const buyLink = (store: string, ext = '/ext'): Element =>
    elementWith('a', 'href', `${ext}?u=${encodeURIComponent(store)}`);

  test('should take an address on the store as what a buy link sells', () => {
    const url = `https://www.xbox.com/games/store/TUNIC/${id}`;

    expect(storeProduct(buyLink(url))).toEqual({ id, url });
  });

  test.each([
    { name: "a script written as the store's address", link: buyLink(`javascript://www.xbox.com/%0aalert(1)/${id}`) },
    {
      name: "an address of the site's that isn't a web one",
      link: elementWith(
        'a',
        'href',
        `ftp://www.trueachievements.com/ext?u=https://www.xbox.com/games/store/TUNIC/${id}`
      )
    },
    { name: 'another site', link: buyLink(`https://xbox.com.example.com/games/store/TUNIC/${id}`) },
    {
      name: "another site's buy link",
      link: buyLink(`https://www.xbox.com/games/store/TUNIC/${id}`, 'https://example.com/ext')
    }
  ])('should sell nothing from $name', ({ link }) => {
    expect(storeProduct(link)).toBeNull();
  });
});
