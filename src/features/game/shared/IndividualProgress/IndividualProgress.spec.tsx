import { mountForTest, required, setHtml } from '@ta-x-test';

import { getBaseGroupHeader, groupTitle } from '../achievement-groups';
import { progressOf } from '../individual-progress.spec-helpers';

import { IndividualProgress, type AchievementGroup } from './IndividualProgress';

describe('IndividualProgress', () => {
  const baseHeader = (): HTMLElement => required(getBaseGroupHeader(document));
  // A group with nothing won, named and totalled as `header` gives it
  const nothingWon = (header: HTMLElement): AchievementGroup => {
    const progress = required(progressOf(header));

    return {
      title: groupTitle(header),
      maxTAScore: progress.trueAchievement,
      maxGamerScore: progress.gamerscore,
      maxAchievements: progress.achievements,
      won: { achievements: 0, taScore: 0, gamerscore: 0 }
    };
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/game-achievements/won-with-dlc.html');
  });

  test("should show each of a header's stats as won of its total while mounted", () => {
    const header = baseHeader();
    const totals = required(progressOf(header));

    mountForTest(<IndividualProgress header={header} group={nothingWon(header)} />, document.createElement('div'));

    expect(progressOf(header)).toEqual({
      trueAchievement: `0/${totals.trueAchievement}`,
      gamerscore: `0/${totals.gamerscore}`,
      achievements: `0/${totals.achievements}`
    });
  });

  test('should give the header its own text back when unmounted', () => {
    const header = baseHeader();
    const served = header.innerHTML;

    const root = mountForTest(
      <IndividualProgress header={header} group={nothingWon(header)} />,
      document.createElement('div')
    );
    root.unmount();

    expect(header.innerHTML).toBe(served);
  });
});
