import type { ImportedGuide } from './imported-guide';

// An achievement as TrueAchievements shows it, which a guide page's guides are matched to: its id (e.g. 392907), title,
// description and gamerscore
export type GuideAchievement = { id: string; title: string; description: string; gamerscore?: number };

// The game's achievements that share their title with another of its achievements (a game's and its DLC's): being read,
// or unread when the game's achievements page couldn't be
export type SharedTitles = GuideAchievement[] | 'reading' | 'unread';

// One of a page's guides sharing the achievement's title (the first for its link with something to show), with its place
// among them (what a pick saves)
type GuideCandidate = { guide: ImportedGuide; occurrence: number };

// What a guide page has for an achievement: no guide with its title; the guide (picked: the user chose it; also: the
// others linking the same achievement, Gamertag Nation's other members' guides to it); or, for the user to choose from,
// several sharing its title that nothing tells apart, or the only one, where it may be another achievement's
export type GuideMatch =
  | { kind: 'none' }
  | { kind: 'found'; guide: ImportedGuide; picked: boolean; also?: ImportedGuide[] }
  | { kind: 'unsettled'; candidates: GuideCandidate[] };

// Whether two descriptions are one achievement's, case, spacing and punctuation aside. It has one until it's won and
// another for after, mostly the same but for the verb they open with: "Win a game playing as the Poles" and "Won a game
// playing as the Poles", "Find all the cats" and "You've found all the cats!". Either can be on either side:
// TrueAchievements' list has the second for what the viewer has won, and XboxAchievements for some of a game's guides,
// won or not. So the opening verb counts by its first letter alone, past a "You've" or a "Have"; a number there still
// counts whole. One worded another way altogether isn't recognised
const sameDescription = (a: string | undefined, b: string | undefined): boolean => {
  const wording = (text = ''): string =>
    text
      .toLowerCase()
      .replace(/['\u2019]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .replace(/^(?:youve|you|have|had) /, '')
      .replace(/^(\p{L})\S* /u, '$1 ');
  return wording(a) !== '' && wording(a) === wording(b);
};

// How well a guide fits an achievement with its title: by the description, then what it's worth. The gamerscore counts
// for less, as a guide page for another version of the game can have another (Grand Theft Auto V's Multi-Disciplined is
// worth 30 on XboxAchievements', and 20 here)
const fit = (guide: ImportedGuide, achievement: GuideAchievement): number =>
  (sameDescription(guide.description, achievement.description) ? 2 : 0) +
  (guide.gamerscore !== undefined && guide.gamerscore === achievement.gamerscore ? 1 : 0);

// Those that fit best: all of them where none fits
const bestOf = <T>(all: T[], fitOf: (each: T) => number): T[] => {
  const best = Math.max(...all.map(fitOf));
  return all.filter((each) => fitOf(each) === best);
};

// A guide to show: one with some text, a picture or a video. A post that was only a video whose address is broken (one
// on Gamertag Nation is) leaves tags with nothing in them
const content = /<img\b|\bdata-youtube-id=|(?:^|>)(?:\s|&nbsp;)*(?!&nbsp;)[^\s<]/;
export const hasContent = (guide: ImportedGuide): boolean => content.test(guide.guide);

// Each page's guides by title, indexed once per list: a page's list is read whole and never changed, so matching every
// row of a long achievements list doesn't search the whole page for each. Dropped with the list
const byTitle = new WeakMap<ImportedGuide[], Map<string, ImportedGuide[]>>();
const titled = (guides: ImportedGuide[], title: string): ImportedGuide[] => {
  let index = byTitle.get(guides);
  if (!index) {
    index = Map.groupBy(guides, (guide) => guide.title);
    byTitle.set(guides, index);
  }
  return index.get(title) ?? [];
};

// Whose a guide with the achievement's title is, where the game may have other achievements titled so: the one it fits
// best, when that's one alone. While the titles are read, or if they couldn't be, only this achievement's own
// description can say, as another may be worth the same
const ownerOf = (
  guide: ImportedGuide,
  achievement: GuideAchievement,
  sharedTitles: SharedTitles
): 'this' | 'another' | 'unknown' => {
  if (typeof sharedTitles === 'string') {
    return sameDescription(guide.description, achievement.description) ? 'this' : 'unknown';
  }

  const others = sharedTitles.filter(({ id, title }) => title === achievement.title && id !== achievement.id);
  if (others.length === 0) {
    return 'this';
  }

  const fitting = bestOf([achievement, ...others], (each) => fit(guide, each));
  if (!fitting.includes(achievement)) {
    return 'another';
  }
  return fitting.length === 1 ? 'this' : 'unknown';
};

// The page's guide for the achievement (picks: the page's picks for its title, by achievement id). Matched by title;
// where several share it (a game's achievement and its DLC's), by the user's pick, then the description and gamerscore,
// then what the picks for the others leave. A page's only guide with a title the game's achievements share
// (sharedTitles) is matched by those two, or else left to the user to link. The achievement page and the guide counts
// both go through this, so they agree
export const matchGuide = (
  guides: ImportedGuide[] | null,
  achievement: GuideAchievement,
  picks: Record<string, number>,
  sharedTitles: SharedTitles
): GuideMatch => {
  // Guides linking the same achievement on the site are one achievement's (Gamertag Nation lists each member's guide to
  // it): the first with something to show is its guide, the others come with it. Each other link is another achievement
  // sharing the title
  const sharing = guides ? titled(guides, achievement.title) : [];
  const found = (guide: ImportedGuide, picked = false): GuideMatch => {
    const also = sharing.filter((other) => other !== guide && other.href === guide.href);
    return { kind: 'found', guide, picked, ...(also.length === 0 ? {} : { also }) };
  };
  const candidates = [...Map.groupBy(sharing, ({ href }) => href).values()].map((guidesToIt, occurrence) => ({
    guide: guidesToIt.find(hasContent) ?? guidesToIt[0],
    occurrence
  }));

  if (candidates.length === 0) {
    return { kind: 'none' };
  }

  const owner = candidates.length === 1 ? ownerOf(candidates[0].guide, achievement, sharedTitles) : 'unknown';
  if (owner !== 'unknown') {
    return owner === 'this' ? found(candidates[0].guide) : { kind: 'none' };
  }

  const picked = candidates.find(({ occurrence }) => occurrence === picks[achievement.id]);
  if (picked) {
    return found(picked.guide, true);
  }

  // The guides the other achievements with the title were given
  const taken = new Set(
    Object.entries(picks).flatMap(([id, occurrence]) => (id === achievement.id ? [] : [occurrence]))
  );
  if (candidates.length === 1) {
    const offered = sharedTitles !== 'reading' && !taken.has(0) && hasContent(candidates[0].guide);
    return offered ? { kind: 'unsettled', candidates } : { kind: 'none' };
  }

  // The guide that fits it best, unless that fits another achievement as well
  const fitting = bestOf(candidates, ({ guide }) => fit(guide, achievement));
  if (fitting.length === 1 && ownerOf(fitting[0].guide, achievement, sharedTitles) === 'this') {
    return found(fitting[0].guide);
  }

  // The last one the others' picks leave is this one's
  const left = candidates.filter(({ occurrence }) => !taken.has(occurrence));

  if (left.length === 1) {
    return found(left[0].guide);
  }
  // Nothing to choose where none has a guide (both of Age of Empires II's Roman Victory entries), or while the titles
  // are read, which may settle it
  const choices = left.length === 0 ? candidates : left;
  return sharedTitles !== 'reading' && choices.some(({ guide }) => hasContent(guide))
    ? { kind: 'unsettled', candidates: choices }
    : { kind: 'none' };
};
