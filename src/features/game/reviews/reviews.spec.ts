import { GamesRegex } from '@ta-x-site';
import { describeEntry } from '@ta-x-test';

import { importReviews } from '../extra-reviews';

import reviews from '.';

describeEntry('game/reviews', {
  run: reviews,
  page: () => vi.spyOn(GamesRegex.Test, 'reviewsUrl'),
  batch: 'Game Reviews',
  tasks: [{ name: 'game:reviews:extra-reviews', task: importReviews }]
});
