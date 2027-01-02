import { oneLine } from '@ta-x-lib';
import { type PartsRoot, type PlacedPart, sharedRootOf, type SharedRoot } from '@ta-x-page';
import { settingsFrom, whileSetting, type EffectiveSetting, type Setting } from '@ta-x-storage';
import { AccordionStyles } from '@ta-x-ui';

// The site's group headers on a game's achievements, DLC and challenges pages: the base game's, then each DLC's. Read
// by collapsible groups and individual progress
export const baseGroupHeader = '.pnl-hd.no-pills.no-pr.game:not(.gamer):not(.dlc)';
export const dlcGroupHeader = '.pnl-hd.dlc';
// Every group header the page shows progress in: the base game's and each DLC's. A page with none has no DLC to
// group by
const groupHeaders = `${baseGroupHeader}, ${dlcGroupHeader}`;

// The stats in a group's header, each the group's total
export const groupStats = {
  taScore: '[title="Maximum TrueAchievement"]',
  gamerscore: '[title="Maximum Gamerscore"]',
  achievements: '[title="Maximum achievements"], [title="Maximum Achievements"]'
} as const;

export const groupTitle = (header: Element): string => oneLine(header.querySelector('h2 a'));

// The base game's header, unless the page has only the Overall DLC Stats (a DLC page's summary)
export const getBaseGroupHeader = (root: ParentNode): HTMLElement | null => {
  const header = root.querySelector<HTMLElement>(baseGroupHeader);

  return header && groupTitle(header) !== 'Overall DLC Stats' ? header : null;
};

export const getDlcGroupHeaders = (root: ParentNode): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(dlcGroupHeader)
];

// The headers progress is shown in, on the page itself
export const getProgressGroupHeaders = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(groupHeaders)];

// The root shared by every feature that adds to an achievement group, by the group's header: the header stays put when
// collapsible groups moves the lists below it
export const achievementGroupOf = (header: Element): SharedRoot => sharedRootOf(header);

// The same, for the group a list of achievements is in. Lists under no header (a game without DLC) are one
// group, by the first of them
export const achievementGroupOfList = (list: Element): SharedRoot => {
  let owner = list.parentElement?.matches(`.${AccordionStyles.accordionContent}`) ? list.parentElement : list;

  for (let above = owner.previousElementSibling; above; above = above.previousElementSibling) {
    if (above.matches(groupHeaders)) {
      return achievementGroupOf(above);
    }
    if (above.matches('ul.ach-panels')) {
      owner = above;
    }
  }

  return achievementGroupOf(owner);
};

interface GroupParts {
  root: PartsRoot;
  parts: PlacedPart[];
}

interface GroupedParts {
  // A part for a row of this list, shown by the next `show`
  add: (list: Element, part: PlacedPart) => void;
  // Shows the parts of each group added to since the last
  show: () => void;
  // Takes every part away
  clear: () => void;
}

// A feature's parts in the rows of achievement lists, each group's shown from the root its features share
export const groupedParts = (feature: string): GroupedParts => {
  // A group's lists share its root, so its parts are shown together
  const byList = new Map<Element, GroupParts>();
  const byRoot = new Map<SharedRoot, GroupParts>();
  const changed = new Set<GroupParts>();

  const groupOf = (list: Element): GroupParts => {
    const known = byList.get(list);
    if (known) {
      return known;
    }

    const root = achievementGroupOfList(list);
    const group = byRoot.get(root) ?? { root: root.partsOf(feature), parts: [] };
    byList.set(list, group);
    byRoot.set(root, group);

    return group;
  };

  return {
    add: (list, part) => {
      const group = groupOf(list);
      group.parts.push(part);
      changed.add(group);
    },
    show: () => {
      changed.forEach(({ root, parts }) => root.show(parts));
      changed.clear();
    },
    clear: () => byRoot.forEach(({ root }) => root.show([]))
  };
};

const hasDlcGroups = (): boolean => document.querySelector(groupHeaders) !== null;

// While `setting` is on, `apply` on a game with DLC groups, live: turned off, its cleanup gives the page back. A page
// without them has nothing to apply to; it stays registered, so its setting (and, for an effective setting, every
// setting it picks between) still applies live. Returns the stop
export const whileOnDlcGroups = (
  setting: Setting<boolean> | EffectiveSetting<boolean>,
  apply: (aborted: AbortSignal) => Promise<(() => void) | undefined>
): (() => void) =>
  whileSetting(
    settingsFrom(setting),
    () => setting.value,
    async (aborted) => (hasDlcGroups() ? apply(aborted) : undefined)
  );
