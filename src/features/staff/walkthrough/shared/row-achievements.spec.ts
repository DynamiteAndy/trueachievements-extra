import { readFixture, setHtml } from '@ta-x-test';

import { readGameAchievements, type GameAchievement } from './game-achievements';
import {
  readAchievementRows,
  readManagedPages,
  readSharedNameIds,
  repeatedNames,
  rowFinder,
  rowIdentity,
  type RowAchievementIds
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
  const achievements = (): GameAchievement[] => readGameAchievements(area86());
  const readIds = (): Promise<RowAchievementIds> =>
    readSharedNameIds(readAchievementRows(rows()), readManagedPages(document), [achievements()]);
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

  test("should look only at the names two of one game's achievements share", async () => {
    answerPagePreviews();

    expect((await readIds()).names).toEqual(new Set(['inside the converter']));
  });

  // A game stack's versions: each game names First Steps once
  test('should fetch nothing for a name only once on each game', async () => {
    const fetched = answerPagePreviews();
    const firstSteps = achievements().filter(({ title }) => title === 'First Steps');

    const read = await readSharedNameIds(readAchievementRows(rows()), readManagedPages(document), [
      firstSteps,
      firstSteps
    ]);

    expect(read).toEqual({ ids: new Map(), names: new Set() });
    expect(fetched).not.toHaveBeenCalled();
  });

  test('should fetch nothing for a shared name it was not asked about', async () => {
    const fetched = answerPagePreviews();

    const read = await readSharedNameIds(
      readAchievementRows(rows()),
      readManagedPages(document),
      [achievements()],
      new Set(['first steps'])
    );

    expect(read.names).toEqual(new Set());
    expect(fetched).not.toHaveBeenCalled();
  });

  test("should give each row of a shared name the id its page's preview has, fetching only those pages", async () => {
    const fetched = answerPagePreviews();

    const { ids } = await readIds();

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

    const { ids } = await readIds();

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

    const { ids } = await readIds();

    expect(idsByRow(ids)).toEqual([
      ['Inside the Converter', '2', '309445'],
      ['Inside the Converter', '2', '309449'],
      ['First Steps', '2', undefined],
      ['Inside the Converter', '3', '309449'],
      ['First Steps', '3', undefined]
    ]);
  });

  describe("finding an achievement's row", () => {
    const first = { title: 'Inside the Converter', id: '309445' };
    const second = { title: 'Inside the Converter', id: '309449' };
    const firstSteps = { title: 'First Steps', id: '309453' };
    const pageOf = (row: HTMLTableRowElement | 'unknown' | undefined): string | undefined =>
      row instanceof HTMLTableRowElement ? row.querySelector('.c2')?.textContent.trim() : row;
    const found = async (wanted: { title: string; id: string }[]): Promise<(string | undefined)[]> => {
      const findRow = rowFinder(readAchievementRows(rows()), await readIds());
      return wanted.map((achievement) => pageOf(findRow(achievement)));
    };

    test('should find a shared name by its id, and any other by its name, at its first row', async () => {
      answerPagePreviews();

      expect(await found([first, second, firstSteps])).toEqual(['2', '3', '2']);
    });

    test('should find no row for an achievement the table does not list', async () => {
      answerPagePreviews();

      expect(
        await found([
          { title: 'Inside the Converter', id: '1' },
          { title: 'Not listed', id: '2' }
        ])
      ).toEqual([undefined, undefined]);
    });

    // Page 3's preview can't be read, so its row could be either achievement's
    test("should say a shared name's rows are unknown while any of them has no id", async () => {
      answerPagePreviews(['29269']);

      expect(await found([first, second, firstSteps])).toEqual(['unknown', 'unknown', '2']);
    });

    test('should give a row its id or its name, and none when it could be either achievement', async () => {
      answerPagePreviews(['29269']);
      const read = await readIds();

      expect(readAchievementRows(rows()).map((row) => rowIdentity(row, read))).toEqual([
        '#309445',
        'first steps',
        undefined,
        'first steps'
      ]);
    });
  });
});
