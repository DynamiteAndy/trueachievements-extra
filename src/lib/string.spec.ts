import { counted, countIn, oneLine, plural, toInt } from './string';

describe('counted', () => {
  test.concurrent.each([
    { count: 0, expected: '0 guides' },
    { count: 1, expected: '1 guide' },
    { count: 2, expected: '2 guides' }
  ])('should write $count as $expected', ({ count, expected }) => {
    expect(counted(count, 'guide')).toBe(expected);
  });

  test('should use the plural given', () => {
    expect(counted(3, 'entry', 'entries')).toBe('3 entries');
  });
});

describe('plural', () => {
  test.concurrent.each([
    { count: 1, expected: 'rating' },
    { count: 5, expected: 'ratings' }
  ])('should give $expected for $count', ({ count, expected }) => {
    expect(plural(count, 'rating')).toBe(expected);
  });
});

describe('oneLine', () => {
  test.concurrent.each([
    { text: '\n    Gears of War:\n    Judgment  walkthrough\u00a0', expected: 'Gears of War: Judgment walkthrough' },
    { text: '  ', expected: '' }
  ])('should give $text as "$expected"', ({ text, expected }) => {
    expect(oneLine({ textContent: text })).toBe(expected);
  });

  test('should give no text for no element', () => {
    expect([oneLine(null), oneLine(undefined)]).toEqual(['', '']);
  });
});

describe('countIn', () => {
  test.concurrent.each([
    { text: ' 28 ', expected: 28 },
    { text: '(17)', expected: 17 },
    { text: '1,204 ratings', expected: 1204 },
    { text: 'Add a guide', expected: 0 }
  ])('should read $text as $expected', ({ text, expected }) => {
    expect(countIn({ textContent: text })).toBe(expected);
  });

  test('should read no element as 0', () => {
    expect([countIn(null), countIn(undefined)]).toEqual([0, 0]);
  });
});

describe('toInt', () => {
  test.concurrent.each([
    { input: '12', expected: 12 },
    // As the site writes its stats
    { input: '1,234', expected: 1234 },
    { input: 12, expected: 12 },
    { input: 'a', expected: null },
    { input: null, expected: null }
  ])('should parse $input to $expected', ({ input, expected }) => {
    expect(toInt(input)).toEqual(expected);
  });
});
