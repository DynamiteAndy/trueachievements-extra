import { useFakeTimers } from '@ta-x-test';

import { getOwnerProgressUrl, rememberOwnerProgressUrl } from './owner-progress-urls';

describe('forum/view-thread/show-owner-progress/owner-progress-urls', () => {
  const mirrorsEdge = 'https://www.trueachievements.com/game/Mirrors-Edge/walkthrough';
  const madRiders = 'https://www.trueachievements.com/game/Mad-Riders/walkthrough';
  const day = 24 * 60 * 60 * 1000;

  test("should remember a thread's walkthrough page, and have none for another thread", async () => {
    await rememberOwnerProgressUrl('387144', mirrorsEdge);

    expect(await getOwnerProgressUrl('387144')).toBe(mirrorsEdge);
    expect(await getOwnerProgressUrl('162276')).toBeNull();
  });

  test('should forget a page 90 days after it was last saved, and saving it again keeps it another 90', async () => {
    useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-21T12:00:00Z') });
    await rememberOwnerProgressUrl('387144', mirrorsEdge);
    await rememberOwnerProgressUrl('162276', madRiders);

    vi.setSystemTime(Date.now() + 60 * day);
    await rememberOwnerProgressUrl('162276', madRiders);
    vi.setSystemTime(Date.now() + 31 * day);

    expect(await getOwnerProgressUrl('387144')).toBeNull();
    expect(await getOwnerProgressUrl('162276')).toBe(madRiders);
  });
});
