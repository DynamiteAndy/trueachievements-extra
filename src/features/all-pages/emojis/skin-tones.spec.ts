import { setSettings } from '@ta-x-test';

import { inTones, tickedTones } from './skin-tones';

const light = '\u{1F3FB}';
const dark = '\u{1F3FF}';

describe('all-pages/emojis/skin-tones', () => {
  // One that comes in tones, one whose tones take the place of its U+FE0F, two people in a tone each (its plain and
  // same-tone versions listed too), and three with no tones: a face, a family and a flag
  const emojis = [
    '👍',
    `👍${light}`,
    `👍${dark}`,
    '\u261D\uFE0F',
    `\u261D${light}`,
    '🧑‍🤝‍🧑',
    `🧑${light}‍🤝‍🧑${light}`,
    `🧑${light}‍🤝‍🧑${dark}`,
    '😀',
    '👪',
    '\u{1F3F3}\uFE0F'
  ].map((char) => ({ char }));
  const always = ['😀', '👪', '\u{1F3F3}\uFE0F'];
  const shown = (...tones: string[]): string[] => inTones(emojis, new Set(tones)).map(({ char }) => char);

  test.each([
    { name: 'yellow', tones: [''], expected: ['👍', '\u261D\uFE0F', '🧑‍🤝‍🧑'] },
    { name: 'one tone', tones: [light], expected: [`👍${light}`, `\u261D${light}`, `🧑${light}‍🤝‍🧑${light}`] },
    {
      name: 'both tones of two people',
      tones: [light, dark],
      expected: [`👍${light}`, `👍${dark}`, `\u261D${light}`, `🧑${light}‍🤝‍🧑${light}`, `🧑${light}‍🤝‍🧑${dark}`]
    },
    { name: 'no tone', tones: [], expected: [] }
  ])('should give the emojis of $name, and always those that come in none', ({ tones, expected }) => {
    expect(shown(...tones)).toEqual([...expected, ...always]);
  });

  test('should follow the ticked settings, yellow alone to start with', () => {
    expect([...tickedTones.value]).toEqual(['']);

    setSettings({ 'allPages.emojiSkinTones.yellow': false, 'allPages.emojiSkinTones.dark': true });

    expect([...tickedTones.value]).toEqual([dark]);
  });
});
