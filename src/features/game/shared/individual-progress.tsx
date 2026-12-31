import { fetchOk, parsePage } from '@ta-x-fetch';
import { callAll, oneLine, timed, toInt, yieldToPage } from '@ta-x-lib';
import { allAchievementsShown, GamesRegex, wonAchievementsShown } from '@ta-x-site';
import { AccordionStyles } from '@ta-x-ui';

import {
  achievementGroupOf,
  dlcGroupHeader,
  getBaseGroupHeader,
  getDlcGroupHeaders,
  getProgressGroupHeaders,
  groupStats,
  groupTitle
} from './achievement-groups';
import { IndividualProgress, type AchievementGroup } from './IndividualProgress';

const stat = (header: Element, selector: string): string => oneLine(header.querySelector(selector));

// The site's lists in a group's next element: the list itself, or the lists collapsible groups moved into its wrapper
// (turned on live, individual progress can start after them, reading the page as they left it)
const listsIn = (child: HTMLElement): HTMLElement[] => {
  if (child.tagName === 'UL') {
    return [child];
  }

  return child.classList.contains(AccordionStyles.accordionContent)
    ? [...child.children].filter((list): list is HTMLElement => list instanceof HTMLElement && list.tagName === 'UL')
    : [];
};

// The total of an attribute the site puts on each won achievement (data-af its TrueAchievement score, data-bf its
// gamerscore)
const sumOf = (achievements: HTMLElement[], attribute: string): number =>
  achievements.reduce(
    (total, achievement) => total + (toInt(achievement.querySelector(`[${attribute}]`)?.getAttribute(attribute)) ?? 0),
    0
  );

// A group's totals from its header, and what's won of the achievements in the lists from `first` on, up to a header
// `stop` matches. What's won is added up here, as keeping the rows for later would keep the whole fetched page in memory
const createAchievementGroup = (header: HTMLElement, first: ChildNode | null, stop: string): AchievementGroup => {
  const won: HTMLElement[] = [];

  for (let child = first; child; child = child.nextSibling) {
    if (!(child instanceof HTMLElement)) {
      continue;
    }
    if (child.matches(stop)) {
      break;
    }
    for (const list of listsIn(child)) {
      won.push(...list.querySelectorAll<HTMLElement>('li.w'));
    }
  }

  return {
    title: groupTitle(header),
    maxTAScore: stat(header, groupStats.taScore),
    maxGamerScore: stat(header, groupStats.gamerscore),
    maxAchievements: stat(header, groupStats.achievements),
    won: { achievements: won.length, taScore: sumOf(won, 'data-af'), gamerscore: sumOf(won, 'data-bf') }
  };
};

// The base game's achievements run from its first list to the next header of any kind; each DLC's from its header to
// the next DLC's
const getAchievementGroups = (main: HTMLElement): AchievementGroup[] => {
  const baseHeader = getBaseGroupHeader(main);

  return [
    ...(baseHeader ? [createAchievementGroup(baseHeader, main.querySelector('.ach-panels'), '.pnl-hd')] : []),
    ...getDlcGroupHeaders(main).map((header) => createAchievementGroup(header, header.nextSibling, dlcGroupHeader))
  ];
};

// Shows a header's progress from the group of its name, if there is one, in the root its group's features share. Returns
// what gives the header its own text back
const showGroupProgress = (header: HTMLElement, groups: AchievementGroup[]): (() => void) => {
  const title = groupTitle(header).toLowerCase();
  const group = groups.find((candidate) => candidate.title.toLowerCase() === title);
  if (!group) {
    return () => undefined;
  }

  const slot = achievementGroupOf(header).slotOf('individual-progress');
  slot.show(<IndividualProgress header={header} group={group} />);

  return () => slot.show(null);
};

// Started once the list is parsed, in a task of its own, as it reads every row. Applied live by the achievements, DLC
// and challenges pages (whileSetting): `aborted` says it was turned off meanwhile. Each header is
// handed to an IndividualProgress controller, and the function returned unmounts them, which puts each header's own text
// back
export const applyIndividualProgress = async (aborted?: AbortSignal): Promise<(() => void) | undefined> => {
  await yieldToPage();
  if (aborted?.aborted) {
    return undefined;
  }

  let mainElement: HTMLElement | null;
  if (allAchievementsShown() === true || wonAchievementsShown()) {
    // On All the page is the full list, and on Won it lists every achievement won under each group's header with the
    // group's totals, which is all the progress needs
    mainElement = document.querySelector('main');
  } else {
    // Not Won, or a challenges page: the full list, fetched fresh, as a copy cached earlier would miss what's been won
    // since (a Not Won page can't work the totals out itself: a header's TrueAchievement total isn't its rows' sum)
    const url = GamesRegex.Test.challengesUrl()
      ? window.location.href.replace('/challenges', '/achievements')
      : window.location.href;
    const page = await (await fetchOk(url)).text();

    mainElement = parsePage(page).querySelector('main');
  }

  if (!mainElement || aborted?.aborted) {
    return undefined;
  }

  const groups = getAchievementGroups(mainElement);
  const cleanups = timed('Individual progress: headers', () =>
    getProgressGroupHeaders().map((header) => showGroupProgress(header, groups))
  );

  return () => callAll(cleanups);
};
