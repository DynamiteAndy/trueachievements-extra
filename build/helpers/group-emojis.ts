import { compress } from 'compress-json';

interface Emoji {
  char: string;
  name: string;
  group: string;
}

// Asks for the colour emoji where a character is a plain symbol too
const emojiStyle = /\uFE0F/g;

// emoji.json lists some emojis again with fewer of those marks (Unicode's older or partial spellings), which look the
// same or like a plain symbol: only the one with the most, Unicode's own form, is kept
const withoutCopies = (emojis: Emoji[]): Emoji[] => {
  const marks = ({ char }: Emoji): number => char.match(emojiStyle)?.length ?? 0;
  const fullest = new Map<string, Emoji>();

  for (const emoji of emojis) {
    const bare = emoji.char.replace(emojiStyle, '');
    const kept = fullest.get(bare);
    if (!kept || marks(emoji) > marks(kept)) {
      fullest.set(bare, emoji);
    }
  }

  const kept = new Set(fullest.values());
  return emojis.filter((emoji) => kept.has(emoji));
};

// emoji.json's emojis by group, as the emoji picker lists them
const groupEmojis = (source: string) => {
  const grouped: Record<string, { char: string; name: string }[]> = {};

  for (const { char, name, group } of withoutCopies(JSON.parse(source) as Emoji[])) {
    (grouped[group] ??= []).push({ char, name });
  }

  return Object.entries(grouped).map(([group, emojis]) => ({
    group,
    emojis
  }));
};

// The same, compressed with compress-json as the build ships them (the emoji picker decompresses them)
export const compressedEmojis = (source: string) => compress(groupEmojis(source));
