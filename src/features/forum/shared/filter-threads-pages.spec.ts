import { isAppliedLive, settings, type Setting } from '@ta-x-storage';
import { expectAppliesLive, setHtml, setSettings, tick } from '@ta-x-test';

import { filterThreads as filterGameForum } from '../../game/forum/filter-threads';
import filterMyThreads from '../my-threads/filter-threads';
import filterBoard from '../view-board/filter-threads';

const { forum } = settings;
const { forum: gameForum } = settings.game;

const forumSettings: Setting[] = [forum.threadFilter, forum.threadFilterKeywords];
const ownSettings = (own: typeof forum.myThreads | typeof gameForum): Setting[] => [
  own.overrideForumThreadFilter,
  own.threadFilter,
  own.threadFilterKeywords
];

// Which settings each page's thread filter runs from. The filtering is filter-threads.spec's, and which setting wins is
// effective-settings.spec's. All three read the same rows, so they run on the my threads page
describe.each([
  { page: 'a board', run: filterBoard, live: forumSettings },
  { page: 'my threads', run: filterMyThreads, live: [...forumSettings, ...ownSettings(forum.myThreads)] },
  { page: "a game's forum", run: filterGameForum, live: [...forumSettings, ...ownSettings(gameForum)] }
])('the thread filter on $page', ({ run, live }) => {
  beforeEach(() => {
    setHtml('@ta-x-test-views/forum-thread-list/my-threads.html');
    setSettings({ 'forum.threadFilterKeywords': ['free content'] });
  });

  test('should apply live: the filter on, off and on again from the menu, off giving every thread back', async () => {
    onTestFinished(run());
    await tick();

    await expectAppliesLive(forum.threadFilter);
  });

  test('should apply each setting its filter and keywords come from live, while running only', async () => {
    const stop = run();
    await tick();

    expect(live.filter((setting) => !isAppliedLive(setting))).toEqual([]);

    stop();

    expect(live.filter(isAppliedLive)).toEqual([]);
  });
});
