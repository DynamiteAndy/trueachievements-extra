import { computed } from '@preact/signals';
import { settings } from '@ta-x-storage';

const { emojiSkinTones } = settings.allPages;

// The skin tones an emoji can come in, each with the setting that shows it in the picker and the character that gives
// an emoji the tone (none for yellow), named as Unicode names them
export const skinTones = [
  { name: 'Yellow', modifier: '', setting: emojiSkinTones.yellow },
  { name: 'Light skin tone', modifier: '\u{1F3FB}', setting: emojiSkinTones.light },
  { name: 'Medium-light skin tone', modifier: '\u{1F3FC}', setting: emojiSkinTones.mediumLight },
  { name: 'Medium skin tone', modifier: '\u{1F3FD}', setting: emojiSkinTones.medium },
  { name: 'Medium-dark skin tone', modifier: '\u{1F3FE}', setting: emojiSkinTones.mediumDark },
  { name: 'Dark skin tone', modifier: '\u{1F3FF}', setting: emojiSkinTones.dark }
];

// The modifiers of the tones ticked in the settings menu
export const tickedTones = computed<ReadonlySet<string>>(
  () => new Set(skinTones.filter(({ setting }) => setting.value).map(({ modifier }) => modifier))
);

const modifiersOf = (char: string): string[] => char.match(/[\u{1F3FB}-\u{1F3FF}]/gu) ?? [];

// The emoji whatever its tone. U+FE0F, which asks for the colour emoji, goes too: a modifier takes its place
const withoutTones = (char: string): string => char.replace(/[\u{1F3FB}-\u{1F3FF}]|\uFE0F/gu, '');

// The emojis whose tones are all among `tones`: one with two people of different tones needs both. An emoji with no
// modifier is yellow where the list has it in other tones too, and has no tone otherwise, so always shows
export const inTones = <T extends { char: string }>(emojis: T[], tones: ReadonlySet<string>): T[] => {
  const comeInTones = new Set(
    emojis.filter(({ char }) => modifiersOf(char).length > 0).map(({ char }) => withoutTones(char))
  );

  return emojis.filter(({ char }) => {
    const modifiers = modifiersOf(char);
    const own = modifiers.length === 0 && comeInTones.has(withoutTones(char)) ? [''] : modifiers;

    return own.every((modifier) => tones.has(modifier));
  });
};
