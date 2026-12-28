import { useFakeTimers } from '@ta-x-test';

import { getPageWalkthrough, rememberPages } from './preview-page-walkthroughs';

describe('staff/walkthrough/walkthrough-preview/preview-page-walkthroughs', () => {
  const day = 24 * 60 * 60 * 1000;

  test('should find the walkthrough of each remembered page, and none for another page', async () => {
    await rememberPages('3567', ['22622', '22623']);

    expect([
      await getPageWalkthrough('22622'),
      await getPageWalkthrough('22623'),
      await getPageWalkthrough('7881')
    ]).toEqual(['3567', '3567', null]);
  });

  test('should forget a page 90 days after it was last saved, and saving it again keeps it another 90', async () => {
    useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-21T12:00:00Z') });
    await rememberPages('3567', ['22622', '22623']);

    vi.setSystemTime(Date.now() + 60 * day);
    await rememberPages('3567', ['22623']);
    vi.setSystemTime(Date.now() + 31 * day);

    expect([await getPageWalkthrough('22622'), await getPageWalkthrough('22623')]).toEqual([null, '3567']);
  });
});
