import { getAccordions, getSettings } from '@ta-x-test';

import { GameCollectionSettings } from './GameCollectionSettings';

describe('GameCollectionSettings', () => {
  test('should render its settings, bound to their settings', () => {
    expect(getSettings(<GameCollectionSettings />)).toEqual([
      ['ta-x-gamer-game-collection-remove-games', 'gamer.gameCollection.removeGames']
    ]);
  });

  test('should put them in an accordion', () => {
    expect(getAccordions(<GameCollectionSettings />)).toEqual(['Game Collection']);
  });
});
