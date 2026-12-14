import { signal } from '@preact/signals';
import { stored } from '@ta-x-storage';

// Which of a guide page's guides sharing a title the user picked for each achievement with that title: by the page,
// then the title, then the achievement's id (e.g. 392907), the guide's place among the page's guides with that title
export type PickedGuides = Record<string, Record<string, Record<string, number>>>;

const picks = stored<PickedGuides>('extraGuidesPickedGuides', {});

// For the pages that change the picks (reloadOnReturn)
export const pickedGuidesKey = picks.key;

// The picks, read once a page loads, and changed here as the user picks
export const pickedGuides = signal<PickedGuides>(picks.get());

const save = (next: PickedGuides): void => {
  picks.set(next);
  pickedGuides.value = next;
};

// A page's picks for the achievements with a title
export const picksFor = (all: PickedGuides, url: string, title: string): Record<string, number> =>
  all[url]?.[title] ?? {};

// Without the entries left empty, so a page with no picks isn't kept
const nonEmpty = <T extends object>(entries: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => Object.keys(value).length !== 0));

const savePicks = (url: string, title: string, titlePicks: Record<string, number>): void => {
  const current = picks.get();
  save(nonEmpty({ ...current, [url]: nonEmpty({ ...current[url], [title]: titlePicks }) }));
};

// Picks the guide (its place among the page's guides titled so) for the achievement
export const pickGuide = (url: string, title: string, achievementId: string, occurrence: number): void =>
  savePicks(url, title, { ...picksFor(picks.get(), url, title), [achievementId]: occurrence });

// Takes back the achievement's pick, so it's asked again (unless its description settles it)
export const unpickGuide = (url: string, title: string, achievementId: string): void =>
  savePicks(
    url,
    title,
    Object.fromEntries(Object.entries(picksFor(picks.get(), url, title)).filter(([id]) => id !== achievementId))
  );

// Forgets a guide page's picks, once no game links it
export const forgetPickedGuides = (url: string): void => {
  const current = picks.get();

  if (current[url]) {
    save(Object.fromEntries(Object.entries(current).filter(([page]) => page !== url)));
  }
};
