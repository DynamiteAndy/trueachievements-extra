import { allConcurrently } from '@ta-x-lib';
import { GamesRegex } from '@ta-x-site';

import { importReviews } from '../extra-reviews';

export default async (): Promise<void> => {
  if (!GamesRegex.Test.reviewsUrl()) {
    return;
  }

  // Extra Reviews applies live, handing back its stop, which nothing here needs
  await allConcurrently<unknown>('Game Reviews', [{ name: 'game:reviews:extra-reviews', task: importReviews }]);
};
