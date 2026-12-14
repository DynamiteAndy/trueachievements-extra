import { counted, plural, toInt } from './string';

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
