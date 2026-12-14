import { allConcurrently } from '@ta-x-lib';
import { GamesRegex } from '@ta-x-site';

import trailerFallback from './trailer-fallback';

export default async (): Promise<void> => {
  if (!GamesRegex.Test.priceUrl()) {
    return;
  }

  await allConcurrently('Game Price', [{ name: 'game:price:trailer-fallback', task: trailerFallback }]);
};
