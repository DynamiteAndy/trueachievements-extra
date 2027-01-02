import { counted } from '@ta-x-lib';

// The selected games left alone: started, or not shown well enough on the page to tell
export interface Skipped {
  started: number;
  unknown: number;
}

interface Removal {
  total: number;
  // Each game that wasn't removed, by its title where the list showed it
  failed: (string | undefined)[];
  skipped: Skipped;
}

const games = (count: number): string => counted(count, 'game');

const skippedText = ({ started, unknown }: Skipped): (string | false)[] => [
  started > 0 && `${games(started)} already started left in.`,
  unknown > 0 && `${games(unknown)} that couldn't be checked on this page left in.`
];

const sentence = (parts: (string | false)[]): string => parts.filter(Boolean).join(' ');

// The game a step of the run is on, by its title in the list, or by number when the list doesn't show it
export const removingText = (name: string | undefined, step: number, total: number): string =>
  name ? `Removing ${name} (${step} of ${total})` : `Removing game ${step} of ${total}`;

// A failed game by its title when the list showed it, more than one by count
const failedText = (failed: Removal['failed']): string | false => {
  if (failed.length === 0) {
    return false;
  }
  const named = (failed.length === 1 && failed[0]) || games(failed.length);
  return `${named} couldn't be removed, try again.`;
};

// How a run ended
export const removedText = ({ total, failed, skipped }: Removal): string =>
  sentence([`Removed ${total - failed.length} of ${games(total)}.`, failedText(failed), ...skippedText(skipped)]);

// Every selected game was skipped, so there was no run
export const nothingRemovableText = (skipped: Skipped): string =>
  sentence(['No selected game can be removed.', ...skippedText(skipped)]);
