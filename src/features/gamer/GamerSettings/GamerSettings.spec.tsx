import { getAccordions } from '@ta-x-test';

import { GamerSettings } from './GamerSettings';

describe('GamerSettings', () => {
  // Each group's rows are its own spec's
  test('should put each page in its own accordion', () => {
    expect(getAccordions(<GamerSettings />)).toEqual(['Achievements', 'Game Collection']);
  });
});
