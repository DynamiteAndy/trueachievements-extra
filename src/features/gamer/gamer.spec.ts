import { GamerRegex } from '@ta-x-site';
import { describeEntry } from '@ta-x-test';

import achievements from './achievements';
import gameCollection from './game-collection';

import gamer from '.';

describeEntry('gamer', {
  run: gamer,
  page: () => vi.spyOn(GamerRegex.Test, 'all'),
  batch: 'Gamer',
  tasks: [
    { name: 'gamer:achievements', task: achievements },
    { name: 'gamer:game-collection', task: gameCollection }
  ]
});
