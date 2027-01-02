import { type Compressed, decompress } from 'compress-json';
import emojiJson from 'emoji.json';

import { compressedEmojis } from '../../build/helpers/group-emojis';

interface Group {
  group: string;
  emojis: { char: string; name: string }[];
}

describe('build/loaders/emoji-loader', () => {
  const grouped = (emojis: { char: string; name: string; group: string }[]): Group[] =>
    decompress<Group[]>(compressedEmojis(JSON.stringify(emojis)));

  test('should group the emojis, in their order', () => {
    expect(
      grouped([
        { char: '😀', name: 'grinning face', group: 'Smileys & Emotion' },
        { char: '🏁', name: 'chequered flag', group: 'Flags' },
        { char: '😃', name: 'grinning face with big eyes', group: 'Smileys & Emotion' }
      ])
    ).toEqual([
      {
        group: 'Smileys & Emotion',
        emojis: [
          { char: '😀', name: 'grinning face' },
          { char: '😃', name: 'grinning face with big eyes' }
        ]
      },
      { group: 'Flags', emojis: [{ char: '🏁', name: 'chequered flag' }] }
    ]);
  });

  // The copies are the same emoji with fewer U+FE0F: every one of an eye in a speech bubble's four spellings
  test.each([
    { name: 'the fullest first', order: [0, 1, 2, 3] },
    { name: 'the fullest last', order: [3, 2, 1, 0] }
  ])('should keep the fullest spelling of an emoji listed more than once ($name)', ({ order }) => {
    const spellings = [
      '\u{1F441}\uFE0F\u200D\u{1F5E8}\uFE0F',
      '\u{1F441}\u200D\u{1F5E8}\uFE0F',
      '\u{1F441}\uFE0F\u200D\u{1F5E8}',
      '\u{1F441}\u200D\u{1F5E8}'
    ];
    const listed = order.map((index) => ({
      char: spellings[index],
      name: 'eye in speech bubble',
      group: 'Smileys & Emotion'
    }));

    expect(grouped(listed)).toEqual([
      { group: 'Smileys & Emotion', emojis: [{ char: spellings[0], name: 'eye in speech bubble' }] }
    ]);
  });

  test('should list no emoji twice in the picker, keeping the spelling drawn in colour', () => {
    const groups = decompress<Group[]>(emojiJson as unknown as Compressed);

    expect(groups).toHaveLength(10);
    for (const { group, emojis } of groups) {
      const names = emojis.map(({ name }) => name);
      expect(names, group).toEqual([...new Set(names)]);
    }
    // Whose plain spellings are black symbols: a smiley and a keycap
    expect(groups.flatMap(({ emojis }) => emojis.map(({ char }) => char))).toEqual(
      expect.arrayContaining(['\u263A\uFE0F', '\u0023\uFE0F\u20E3'])
    );
  });
});
