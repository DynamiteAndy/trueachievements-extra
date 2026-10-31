import { getAccordions, getSettings } from '@ta-x-test';

import { GamerAchievementsSettings } from './GamerAchievementsSettings';

describe('GamerAchievementsSettings', () => {
  test('should render its settings, bound to their settings', () => {
    expect(getSettings(<GamerAchievementsSettings />)).toEqual([
      ['ta-x-gamer-achievements-add-group-by-game-button', 'gamer.achievements.addGroupByGameButton']
    ]);
  });

  test('should put them in an accordion', () => {
    expect(getAccordions(<GamerAchievementsSettings />)).toEqual(['Achievements']);
  });
});
