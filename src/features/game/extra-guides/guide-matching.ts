import type { ImportedGuide } from './imported-guide';

// An achievement as TrueAchievements shows it, which a guide page's guides are matched to: its id (e.g. 392907), title
// and description
export type GuideAchievement = { id: string; title: string; description: string };

// One of a page's guides sharing the achievement's title (the first for its link), with its place among them (what a
// pick saves)
export type GuideCandidate = { guide: ImportedGuide; occurrence: number };

// What a guide page has for an achievement: no guide with its title; the guide (picked: the user chose it; also: the
// others linking the same achievement, Gamertag Nation's other members' guides to it); or several sharing its title
// that nothing tells apart, for the user to choose from
export type GuideMatch =
  | { kind: 'none' }
  | { kind: 'found'; guide: ImportedGuide; picked: boolean; also?: ImportedGuide[] }
  | { kind: 'unsettled'; candidates: GuideCandidate[] };

// Descriptions as the sites write them: case, spacing and a closing full stop aside
const sameText = (a: string, b: string): boolean => {
  const normal = (text: string): string => text.replace(/\s+/g, ' ').trim().replace(/\.$/, '').toLowerCase();
  return normal(a) === normal(b);
};

// A guide to show: one with content
export const hasContent = (guide: ImportedGuide): boolean => guide.guide.length !== 0;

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

// The page's guide for the achievement (picks: the page's picks for its title, by achievement id). Matched by title;
// where several share it (a game's achievement and its DLC's), by the user's pick, then the description, then what the
// picks for the others leave. The achievement page and the guide counts both go through this, so they agree
export const matchGuide = (
  guides: ImportedGuide[] | null,
  achievement: GuideAchievement,
  picks: Record<string, number>
): GuideMatch => {
  // Guides linking the same achievement on the site are one achievement's (Gamertag Nation lists each member's guide to
  // it): the first is its guide, the others come with it. Each other link is another achievement sharing the title
  const sharing = guides ? titled(guides, achievement.title) : [];
  const found = (guide: ImportedGuide, picked = false): GuideMatch => {
    const also = sharing.filter((other) => other !== guide && other.href === guide.href);
    return { kind: 'found', guide, picked, ...(also.length === 0 ? {} : { also }) };
  };
  const candidates = sharing
    .filter(({ href }, index) => sharing.findIndex((other) => other.href === href) === index)
    .map((guide, occurrence) => ({ guide, occurrence }));

  if (candidates.length <= 1) {
    return candidates.length === 0 ? { kind: 'none' } : found(candidates[0].guide);
  }

  const picked = candidates.find(({ occurrence }) => occurrence === picks[achievement.id]);
  if (picked) {
    return found(picked.guide, true);
  }

  const described = candidates.filter(
    ({ guide }) => guide.description !== undefined && sameText(guide.description, achievement.description)
  );
  if (described.length === 1) {
    return found(described[0].guide);
  }

  // The guides the other achievements with the title were given: the last one left is this one's
  const taken = new Set(
    Object.entries(picks).flatMap(([id, occurrence]) => (id === achievement.id ? [] : [occurrence]))
  );
  const left = candidates.filter(({ occurrence }) => !taken.has(occurrence));

  if (left.length === 1) {
    return found(left[0].guide);
  }
  // Nothing to choose where none has a guide (both of Age of Empires II's Roman Victory entries)
  const choices = left.length === 0 ? candidates : left;
  return choices.some(({ guide }) => hasContent(guide)) ? { kind: 'unsettled', candidates: choices } : { kind: 'none' };
};
