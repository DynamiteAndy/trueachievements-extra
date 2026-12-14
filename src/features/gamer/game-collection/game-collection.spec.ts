import { GamerRegex } from '@ta-x-site';
import { describeEntry } from '@ta-x-test';

import { addRemoveGames } from './add-remove-games';

import gameCollection from '.';

describeEntry('gamer/game-collection', {
  run: gameCollection,
  page: () => vi.spyOn(GamerRegex.Test, 'gamerGameCollectionUrl'),
  batch: 'Gamer Game Collection',
  tasks: [{ name: 'gamer:game-collection:add-remove-games', task: addRemoveGames }]
});
