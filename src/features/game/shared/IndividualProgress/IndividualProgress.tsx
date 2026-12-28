import { callAll, timed, toInt } from '@ta-x-lib';
import { useLayoutEffect } from 'preact/hooks';

import { groupStats, groupTitle } from '../achievement-groups';

// A group's totals as its header gives them, and what's won of each in the full list
export interface AchievementGroup {
  title: string;
  maxTAScore: string;
  maxGamerScore: string;
  maxAchievements: string;
  won: Record<keyof typeof groupStats, number>;
}

// Shows a header stat (its number, in the span beside its icon) as won/total, e.g. 3,819/3,819; returns what puts the
// site's own text back
const showProgress = (header: Element, selector: string, total: string, won: string | number): (() => void) => {
  const value = header.querySelector(selector)?.querySelector('span');
  if (!value) {
    return () => undefined;
  }

  const was = value.textContent;
  value.textContent = `${(toInt(won) ?? 0).toLocaleString('en-US')}/${total}`;

  return () => {
    value.textContent = was;
  };
};

const setGroupProgress = (headers: HTMLElement[], groups: AchievementGroup[]): (() => void)[] =>
  headers.flatMap((header) => {
    const title = groupTitle(header).toLowerCase();
    const group = groups.find((candidate) => candidate.title.toLowerCase() === title);

    if (!group) {
      return [];
    }

    const { won } = group;
    // All won: the totals as they are
    const allWon = won.achievements === toInt(group.maxAchievements);

    return [
      showProgress(header, groupStats.taScore, group.maxTAScore, allWon ? group.maxTAScore : won.taScore),
      showProgress(header, groupStats.gamerscore, group.maxGamerScore, allWon ? group.maxGamerScore : won.gamerscore),
      showProgress(header, groupStats.achievements, group.maxAchievements, won.achievements)
    ];
  });

interface IndividualProgressProps {
  // The site's group headers on the page, whose stats it rewrites
  headers: HTMLElement[];
  // Each group's totals and what's won of them, read from the full list
  groups: AchievementGroup[];
}

// A controller for the site's group headers: while mounted, each header's stats show what was won of its group's
// totals; unmounted, each header gets its own text back. It renders nothing of its own
export const IndividualProgress = ({ headers, groups }: IndividualProgressProps) => {
  useLayoutEffect(() => {
    const putBack = timed('Individual progress: headers', () => setGroupProgress(headers, groups));

    return () => callAll(putBack);
  }, [headers, groups]);

  return null;
};
