import * as page from '@ta-x-page';
import { find, required, setHtml } from '@ta-x-test';

import { achievementGroupOf, achievementGroupOfList, getDlcGroupHeaders } from './achievement-groups';
import { addAchievementLeaderboardLink } from './add-achievement-leaderboard-link';
import { applyCollapsibleGroups } from './collapsible-groups';
import { applyIndividualProgress } from './individual-progress';
import { progressHeaders, progressOf } from './individual-progress.spec-helpers';
import styles from './styles';

describe('game/shared/achievement-groups', () => {
  const features = {
    links: addAchievementLeaderboardLink,
    collapsible: applyCollapsibleGroups,
    progress: applyIndividualProgress
  };
  type Feature = keyof typeof features;
  const all = Object.keys(features) as Feature[];
  const orders = all.flatMap((first) =>
    all
      .filter((second) => second !== first)
      .map((second) => [first, second, ...all.filter((f) => f !== first && f !== second)])
  );

  const shown = (): Record<Feature, boolean> => ({
    links: document.querySelector(`a.${styles.achievementLeaderboardLinks}`) !== null,
    collapsible: document.querySelector(`.${styles.collapseIcon}`) !== null,
    progress: required(progressOf(progressHeaders().baseGame)).achievements.includes('/')
  });

  beforeEach(() => {
    setHtml('@ta-x-test-views/game-achievements/gears-of-war-won.html', {
      url: 'https://www.trueachievements.com/game/Gears-of-War/achievements?gamerid=12345'
    });
  });

  test("should put everything a group's features add in one root for each group", async () => {
    const ownRoots = [vi.spyOn(page, 'mount'), vi.spyOn(page, 'mountDetached'), vi.spyOn(page, 'partsRoot')];
    const groupRoots = vi.spyOn(page, 'sharedRootOf');

    for (const feature of all) {
      await features[feature]();
    }

    expect(shown()).toEqual({ links: true, collapsible: true, progress: true });
    // The base game's and the two DLCs'
    expect(new Set(groupRoots.mock.results.map(({ value }) => value)).size).toBe(3);
    ownRoots.forEach((ownRoot) => expect(ownRoot).not.toHaveBeenCalled());
  });

  test.each(orders.flatMap((on) => orders.map((off) => ({ on, off }))))(
    'should turn on in the order $on and off in the order $off, each leaving the others',
    async ({ on, off }) => {
      const served = find('main').outerHTML;
      const stops = new Map<Feature, (() => void) | undefined>();
      for (const feature of on) {
        stops.set(feature, await features[feature]());
      }

      const left = new Set(on);
      for (const feature of off) {
        required(stops.get(feature))();
        left.delete(feature);
        expect(shown()).toEqual(Object.fromEntries(all.map((each) => [each, left.has(each)])));
      }

      expect(find('main').outerHTML).toBe(served);
    }
  );

  test("should find a list's group by the header above it, whether or not its lists are collapsible", async () => {
    const lists = [...document.querySelectorAll('main ul.ach-panels')];
    const last = required(lists.at(-1));
    const group = achievementGroupOf(required(getDlcGroupHeaders(document).at(-1)));
    expect(achievementGroupOfList(last)).toBe(group);

    await applyCollapsibleGroups();

    expect(achievementGroupOfList(last)).toBe(group);
    expect(achievementGroupOfList(lists[0])).not.toBe(group);
  });

  test('should take lists under no header as one group', () => {
    setHtml('@ta-x-test-views/game-achievements/lego-pirates.html');
    const groups = [...document.querySelectorAll('main ul.ach-panels')].map(achievementGroupOfList);

    expect(groups).toHaveLength(8);
    expect(new Set(groups).size).toBe(1);
  });

  test('should leave a header the list has no group for as it is', async () => {
    const header = required(progressHeaders().baseGame);
    // A DLC page's summary, which isn't a group
    find('h2 a', header).textContent = 'Overall DLC Stats';
    const served = header.innerHTML;

    await applyIndividualProgress();

    expect(header.innerHTML).toBe(served);
    expect(required(progressOf(progressHeaders().dlc)).achievements).toContain('/');
  });
});
