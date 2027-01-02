import { readFixture, setHtml } from '@ta-x-test';

import { readGameAchievements } from './game-achievements';
import {
  readAchievementRows,
  readManagedPages,
  readRowAchievementIds,
  repeatedNames,
  sharedNames
} from './row-achievements';
import { answerPagePreviews } from './row-achievements.spec-helpers';

// Area 86's walkthrough (4543): the game names two achievements "Inside the Converter" (309445 on page 2, 309449 on
// page 3), and First Steps (309453) is on pages 2 and 3
describe('staff/walkthrough/shared/row-achievements', () => {
  const rows = (): HTMLTableRowElement[] => [
    ...document.querySelectorAll<HTMLTableRowElement>('#scrolllstWalkthroughAchievementID tbody tr')
  ];
  const area86 = (): Document =>
    new DOMParser().parseFromString(readFixture('@ta-x-test-views/game-achievements/area-86.html'), 'text/html');
  const idsByRow = (ids: Map<HTMLTableRowElement, string>): [string, string, string | undefined][] =>
    rows().map((row) => [
      row.querySelector('.c1')?.textContent.trim() ?? '',
      row.querySelector('.c2')?.textContent.trim() ?? '',
      ids.get(row)
    ]);

  beforeEach(() => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/same-name-achievements.html');
  });

  test('should read the pages the manage page lists, numbered in order, with their ids', () => {
    expect(readManagedPages(document)).toEqual([
      { index: '1', title: 'Walkthrough overview', id: '29225' },
      { index: '2', title: 'General hints and tips', id: '29278' },
      { index: '3', title: 'Hello World', id: '29269' },
      { index: '4', title: 'Glass Lab', id: '29273' },
      { index: '5', title: 'Under Construction', id: '29274' },
      { index: '6', title: 'Agility Skills', id: '29275' },
      { index: '7', title: 'Think or Run', id: '29276' },
      { index: '8', title: 'First Encounter', id: '29277' }
    ]);
  });

  test('should find the names the table lists more than once', () => {
    expect(repeatedNames(rows())).toEqual(new Set(['inside the converter', 'first steps']));
  });

  test("should find the names two of one game's achievements share, not a name only once on each game", () => {
    const achievements = readGameAchievements(area86());

    expect(sharedNames([achievements])).toEqual(new Set(['inside the converter']));
    // A game stack's versions: each game names First Steps once
    const firstSteps = achievements.filter(({ title }) => title === 'First Steps');
    expect(sharedNames([firstSteps, firstSteps])).toEqual(new Set());
  });

  test("should give each row of a shared name the id its page's preview has, fetching only those pages", async () => {
    const fetched = answerPagePreviews();

    const ids = await readRowAchievementIds(
      readAchievementRows(rows()),
      readManagedPages(document),
      new Set(['inside the converter'])
    );

    expect(idsByRow(ids)).toEqual([
      ['Inside the Converter', '2', '309445'],
      ['First Steps', '2', undefined],
      ['Inside the Converter', '3', '309449'],
      ['First Steps', '3', undefined]
    ]);
    expect(fetched.mock.calls.map(([url]) => url)).toEqual([
      'https://www.trueachievements.com/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29278',
      'https://www.trueachievements.com/staff/walkthrough/walkthroughpagepreview.aspx?pageid=29269'
    ]);
  });

  test("should leave a row without an id when its page's preview can't be read", async () => {
    answerPagePreviews(['29269']);

    const ids = await readRowAchievementIds(
      readAchievementRows(rows()),
      readManagedPages(document),
      new Set(['inside the converter'])
    );

    expect(idsByRow(ids).map(([, page, id]) => [page, id])).toEqual([
      ['2', '309445'],
      ['2', undefined],
      ['3', undefined],
      ['3', undefined]
    ]);
  });

  // Both on page 2, page 3's (309449) on page 3 too
  test("should give a page's rows of a shared name its preview's ids in turn", async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/same-name-both-on-page-2.html');
    answerPagePreviews([], { '29278': 'same-name-both-on-page-2' });

    const ids = await readRowAchievementIds(
      readAchievementRows(rows()),
      readManagedPages(document),
      new Set(['inside the converter'])
    );

    expect(idsByRow(ids)).toEqual([
      ['Inside the Converter', '2', '309445'],
      ['Inside the Converter', '2', '309449'],
      ['First Steps', '2', undefined],
      ['Inside the Converter', '3', '309449'],
      ['First Steps', '3', undefined]
    ]);
  });

  test('should fetch nothing for no names', async () => {
    const fetched = answerPagePreviews();

    expect(await readRowAchievementIds(readAchievementRows(rows()), readManagedPages(document), new Set())).toEqual(
      new Map()
    );
    expect(fetched).not.toHaveBeenCalled();
  });
});
