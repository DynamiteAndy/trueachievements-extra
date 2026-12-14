import { allConcurrently } from '@ta-x-lib';
import { GamerRegex } from '@ta-x-site';

import { addRemoveGames } from './add-remove-games';

export default async (): Promise<void> => {
  if (!GamerRegex.Test.gamerGameCollectionUrl()) {
    return;
  }

  // Remove games hands back its stop, which nothing here needs
  await allConcurrently<unknown>('Gamer Game Collection', [
    { name: 'gamer:game-collection:add-remove-games', task: addRemoveGames }
  ]);
};
