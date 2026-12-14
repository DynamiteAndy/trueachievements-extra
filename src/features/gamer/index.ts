import { allConcurrently } from '@ta-x-lib';
import { GamerRegex } from '@ta-x-site';

import achievements from './achievements';
import gameCollection from './game-collection';

// Its tab in the settings menu (features/settings-tabs.tsx)
export { GamerSettings } from './GamerSettings';

export default async (): Promise<void> => {
  if (!GamerRegex.Test.all()) {
    return;
  }

  await allConcurrently('Gamer', [
    { name: 'gamer:achievements', task: achievements },
    { name: 'gamer:game-collection', task: gameCollection }
  ]);
};
