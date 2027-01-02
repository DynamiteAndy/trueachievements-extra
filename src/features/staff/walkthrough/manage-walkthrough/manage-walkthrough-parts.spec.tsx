import * as taxFetch from '@ta-x-fetch';
import { memoizedFetches } from '@ta-x-fetch';
import { fromNow } from '@ta-x-lib';
import { StaffRegex } from '@ta-x-site';
import { settings } from '@ta-x-storage';
import {
  arriveFrom,
  changeSettingLive,
  fetchDocumentsThroughMemoizeFetch,
  fetchPagesByUrl,
  find,
  ids,
  mountForTest,
  neverFinds,
  readFixture,
  required,
  setHtml,
  setSettings,
  tick
} from '@ta-x-test';

import { recordPostbackCommands } from '../shared';
import { answerPagePreviews, area86Pages } from '../shared/row-achievements.spec-helpers';

import * as tableLinks from './clickable-table-links';
import { ManageWalkthrough } from './ManageWalkthrough';
import styles from './styles';

import manageWalkthrough from '.';

// The page tweaks the manage walkthrough page makes to the site's own markup, run through the feature as the page
// runs them (the table links and missing buttons left out: they have specs of their own)
describe('staff/walkthrough/manage-walkthrough parts', () => {
  const holder = (): HTMLElement => find('#divWalkthroughHolder');
  const container = (): HTMLElement => find(`.${styles.manageWalkthroughContainer}`);
  const achievementRows = (): HTMLTableRowElement[] => [
    ...document.querySelectorAll<HTMLTableRowElement>('#scrolllstWalkthroughAchievementID tr')
  ];

  // The table links come after a chain of page reads, which a full run on a busy machine can hold past waitFor's own limit
  const linked = { timeout: 4000 };

  // Runs the feature, unmounting its controller when the test ends
  const run = async (): Promise<void> => {
    vi.spyOn(StaffRegex.Walkthroughs.Test, 'manageWalkthroughUrl').mockReturnValue(true);
    onTestFinished(required(await manageWalkthrough()));
    // Its controller has mounted (a lookup that throws if not)
    container();
  };

  // The first achievement listed on a second page too (the fixture's walkthrough has none, so its row is copied onto
  // page 7), with the list's total counting both, as it does live (the fixture's list is cut to a few rows, its total
  // isn't). `rename` gives the copy's name from the first's. Returns the first row's page and the row count
  const addDuplicateAchievement = (rename = (name: string): string => name): { firstPage: string; rows: number } => {
    const [first] = achievementRows();
    const copy = first.cloneNode(true) as HTMLTableRowElement;
    find('.c1', copy).textContent = rename(find('.c1', first).textContent);
    find('.c2', copy).textContent = '7';
    required(first.parentElement).append(copy);
    const rows = achievementRows().length;
    find('#lstWalkthroughAchievementID .total').textContent = `Total records: ${rows}`;

    return { firstPage: find('.c2', first).textContent.trim(), rows };
  };

  beforeEach(() => {
    // A name listed twice has the merge read the walkthrough's games' achievements, to know whether two share it
    fetchDocumentsThroughMemoizeFetch();
    fetchPagesByUrl({
      'walkthroughpreview.aspx?walkthroughid=3567': readFixture(
        '@ta-x-test-views/staff-walkthrough-preview/asdivine-dios.html'
      ),
      '/game/Asdivine-Dios/achievements': readFixture(
        '@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html'
      )
    });
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
  });

  test("should have the table links fetch the selected walkthrough's preview, by the id in its postback link", async () => {
    setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': true });
    const fetched = vi
      .spyOn(taxFetch, 'memoizeFetchDocument')
      .mockResolvedValue(document.implementation.createHTMLDocument());

    await run();

    await vi.waitFor(() =>
      expect(fetched.mock.calls).toEqual([
        [
          'https://www.trueachievements.com/staff/walkthrough/walkthroughpreview.aspx?walkthroughid=3567',
          {},
          { deleteAfter: { value: 4, period: 'hours' } }
        ]
      ])
    );
  });

  // A save can change the walkthrough's games and editors, which the links read from its preview: the copy is dropped
  // before the read, not left to the preview's own drop, which waits for the page to be parsed
  test.each([
    { does: 'keep', arrival: 'a visit from another page', control: null },
    { does: 'keep', arrival: 'a sort of the achievements', control: `a[href*="'lstWalkthroughAchievementIDH'"]` },
    { does: 'drop', arrival: 'a save', control: '#btnSave' }
  ])("should $does the preview's cached copy before reading it after $arrival", async ({ does, control }) => {
    const preview = 'https://www.trueachievements.com/staff/walkthrough/walkthroughpreview.aspx?walkthroughid=3567';
    await memoizedFetches.set(preview, '<html>cached</html>', fromNow({ value: 1, period: 'hours' }));
    if (control) {
      // Clicked on the page before the post back, without the site's handler running
      const stopRecording = recordPostbackCommands();
      document.addEventListener('click', (event) => event.stopImmediatePropagation(), { capture: true, once: true });
      find(control).dispatchEvent(new Event('click', { bubbles: true }));
      stopRecording();
    }
    // A post back arrives with the page's own address as its referrer
    arriveFrom(control ? window.location.href : 'https://www.trueachievements.com/staff');
    setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': true });
    const cachedAtRead: (string | null)[] = [];
    vi.spyOn(taxFetch, 'memoizeFetchDocument').mockImplementation(async (url) => {
      cachedAtRead.push(await memoizedFetches.get(url));
      return document.implementation.createHTMLDocument();
    });

    await run();

    await vi.waitFor(() => expect(cachedAtRead).toEqual([does === 'drop' ? null : '<html>cached</html>']));
  });

  test("should move the hidden Action menu's items into the buttons row, as buttons", async () => {
    await run();

    const buttons = find('.buttons', find('#btnWalkthrough_Options').closest('.content'));
    await vi.waitFor(() =>
      expect([...buttons.querySelectorAll(':scope > a')].map((a) => a.textContent.trim())).toEqual([
        // The site's own
        'Action',
        'Cancel',
        'Save',
        'Add page',
        'View public page',
        'Preview',
        'View and edit content',
        'Clear Cache'
      ])
    );
    expect(document.querySelectorAll('#btnWalkthrough_Options li a')).toHaveLength(0);
    expect([...buttons.querySelectorAll(':scope > a.button')]).toHaveLength(8);
    // Spaced as a row of its own (the moved items have no whitespace between them)
    expect(buttons).toHaveExactClasses(['buttons', styles.manageWalkthroughActionButtonsRow]);
  });

  test('should merge an achievement listed on two pages into one row, and correct the total', async () => {
    const { firstPage, rows } = addDuplicateAchievement();

    await run();

    await vi.waitFor(() => expect(achievementRows()).toHaveLength(rows - 1));
    expect(find('.c2', achievementRows()[0]).textContent.trim()).toBe(`${firstPage}, 7`);
    expect(find('#lstWalkthroughAchievementID .total').textContent).toBe(`Total records: ${rows - 1}`);
  });

  // The ids only matter for a name two achievements of one game share: the merge by name doesn't wait on reading them
  test("should merge an achievement listed on two pages before the walkthrough's preview is read", async () => {
    const { firstPage, rows } = addDuplicateAchievement();
    const read = vi.spyOn(taxFetch, 'memoizeFetchDocument').mockReturnValue(new Promise(() => undefined));

    await run();

    await vi.waitFor(() => expect(read).toHaveBeenCalled());
    expect(achievementRows()).toHaveLength(rows - 1);
    expect(find('.c2', achievementRows()[0]).textContent.trim()).toBe(`${firstPage}, 7`);
    expect(find('#lstWalkthroughAchievementID .total').textContent).toBe(`Total records: ${rows - 1}`);
  });

  // A long list comes in across the parser's pauses: the controller mounts on the panel's start, before its last rows
  // and the total after them
  test('should merge only once the list has been parsed to its total, so a later row is merged too', async () => {
    const { firstPage, rows } = addDuplicateAchievement();
    const copy = required(achievementRows().at(-1));
    const body = required(copy.parentElement);
    const total = find('#lstWalkthroughAchievementID .total');
    const totalParent = required(total.parentElement);
    copy.remove();
    total.remove();

    mountForTest(<ManageWalkthrough holder={holder()} />, holder(), find('#chEditWalkthrough').nextSibling);
    await vi.waitFor(() => expect(ids(container())).toHaveLength(4));
    expect(find('.c2', achievementRows()[0]).textContent.trim()).toBe(firstPage);

    body.append(copy);
    totalParent.append(total);

    await vi.waitFor(() => expect(achievementRows()).toHaveLength(rows - 1));
    expect(find('.c2', achievementRows()[0]).textContent.trim()).toBe(`${firstPage}, 7`);
    expect(total.textContent).toBe(`Total records: ${rows - 1}`);
  });

  test.each([
    { name: 'in another case', rename: (name: string) => name.toUpperCase() },
    { name: 'with spaces around it', rename: (name: string) => `  ${name.trim()} ` }
  ])('should merge an achievement listed again $name, as the table links match names', async ({ rename }) => {
    const { firstPage, rows } = addDuplicateAchievement(rename);

    await run();

    await vi.waitFor(() => expect(achievementRows()).toHaveLength(rows - 1));
    expect(find('.c2', achievementRows()[0]).textContent.trim()).toBe(`${firstPage}, 7`);
  });

  test.each([
    { which: 'its first row', row: 0 },
    { which: 'the copy', row: -1 }
  ])('should leave an achievement listed twice as it is when $which has no pages cell', async ({ row }) => {
    const { rows } = addDuplicateAchievement();
    const withoutPages = required(achievementRows().at(row));
    // The pages are read from the cell after the name, so the name is left the row's last cell
    let next = find('.c1', withoutPages).nextElementSibling;
    while (next) {
      const after = next.nextElementSibling;
      next.remove();
      next = after;
    }
    const total = find('#lstWalkthroughAchievementID .total').textContent;

    await run();

    // The panels moved, so the controller has run its effects
    await vi.waitFor(() => expect(ids(container())).toHaveLength(4));
    expect(achievementRows()).toHaveLength(rows);
    expect(find('#lstWalkthroughAchievementID .total').textContent).toBe(total);
  });

  test('should still move the other sidebar panels when one is missing', async () => {
    find('#chWalkthroughGamers').remove();
    neverFinds('#chWalkthroughGamers');

    await run();

    await vi.waitFor(() =>
      expect(ids(container())).toEqual([
        'chWalkthroughAchievements',
        'chWalkthroughGames',
        'chWalkthroughOtherSiteLink'
      ])
    );
    expect(ids(holder())).toEqual(['chWalkthroughs', 'chEditWalkthrough', styles.manageWalkthroughContainer]);
  });

  test('should give the page back as it was once unmounted', async () => {
    // A duplicate achievement too, so the merge is undone as well
    addDuplicateAchievement();
    const before = holder().innerHTML;
    const editWalkthrough = find('#chEditWalkthrough');

    const root = mountForTest(<ManageWalkthrough holder={holder()} />, holder(), editWalkthrough.nextSibling);
    await vi.waitFor(() => expect(ids(container())).toHaveLength(4));
    await vi.waitFor(() => expect(document.querySelectorAll('#btnWalkthrough_Options li a')).toHaveLength(0));
    root.unmount();

    // Exactly: no empty class attribute left on a site element that had none
    expect(holder().innerHTML).toBe(before);
  });

  test("should leave an Action menu item's own button class on once unmounted", async () => {
    // An item the site has already made a button (none is in the fixture)
    const item = find('#btnWalkthrough_Options li a');
    item.classList.add('button');

    const root = mountForTest(
      <ManageWalkthrough holder={holder()} />,
      holder(),
      find('#chEditWalkthrough').nextSibling
    );
    await vi.waitFor(() => expect(document.querySelectorAll('#btnWalkthrough_Options li a')).toHaveLength(0));
    root.unmount();

    expect(item.closest('#btnWalkthrough_Options')).not.toBeNull();
    expect(item).toHaveExactClasses(['button']);
  });
  // Area 86's walkthrough (4543): the game names two achievements "Inside the Converter", one on page 2 and one on
  // page 3, and First Steps is on both pages, so the site lists four rows
  describe('with two achievements sharing a name', () => {
    const pagesOf = (): [string, string][] =>
      achievementRows().map((row) => [find('.c1', row).textContent.trim(), find('.c2', row).textContent.trim()]);

    // The pages' previews, answered only while let through
    const holdPreviews = () => {
      let answered = Promise.withResolvers<void>();
      const fetched = answerPagePreviews();
      const answerPreviews = required(fetched.getMockImplementation());
      fetched.mockImplementation(async (...args) => {
        await answered.promise;
        return answerPreviews(...args);
      });

      return {
        fetched,
        answer: (): void => answered.resolve(),
        hold: (): void => {
          answered = Promise.withResolvers<void>();
        }
      };
    };
    const linkedIds = (): string[] =>
      achievementRows().map((row) => find<HTMLAnchorElement>('.c1 a', row).pathname.split('/')[1]);

    beforeEach(() => {
      fetchPagesByUrl(area86Pages());
      setHtml('@ta-x-test-views/staff-manage-walkthrough/same-name-achievements.html');
    });

    test('should merge the achievement on two pages, but not the two sharing a name, and correct the total', async () => {
      const fetched = answerPagePreviews();

      await run();

      await vi.waitFor(() => expect(achievementRows()).toHaveLength(3));
      // Only the pages with a row of the shared name
      expect(fetched).toHaveBeenCalledTimes(2);
      expect(pagesOf()).toEqual([
        ['Inside the Converter', '2'],
        ['First Steps', '2, 3'],
        ['Inside the Converter', '3']
      ]);
      expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 3');
    });

    // Both on page 2, page 3's (309449) on page 3 too: page 2's rows take its preview's two ids in turn
    test('should merge the shared-name achievement on two pages by its id, leaving the other on page 2 alone', async () => {
      setHtml('@ta-x-test-views/staff-manage-walkthrough/same-name-both-on-page-2.html');
      answerPagePreviews([], { '29278': 'same-name-both-on-page-2' });

      await run();

      await vi.waitFor(() => expect(achievementRows()).toHaveLength(3));
      expect(pagesOf()).toEqual([
        ['Inside the Converter', '2'],
        ['Inside the Converter', '2, 3'],
        ['First Steps', '2, 3']
      ]);
      expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 3');
    });

    test('should merge by name until the ids are read, then merge again by them, from the rows as the site listed them', async () => {
      const { fetched, answer } = holdPreviews();

      await run();

      // Both names merged by name at first
      await vi.waitFor(() => expect(fetched).toHaveBeenCalled());
      expect(pagesOf()).toEqual([
        ['Inside the Converter', '2, 3'],
        ['First Steps', '2, 3']
      ]);
      expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 2');

      answer();

      await vi.waitFor(() => expect(achievementRows()).toHaveLength(3));
      expect(pagesOf()).toEqual([
        ['Inside the Converter', '2'],
        ['First Steps', '2, 3'],
        ['Inside the Converter', '3']
      ]);
      expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 3');
    });

    // Left, or a postback, while the page previews are still being read: their ids come too late to merge anything
    test('should leave the table as the site listed it when the ids are read after it has unmounted', async () => {
      const { fetched, answer } = holdPreviews();
      const readIds = vi.spyOn(tableLinks, 'readTableAchievementIds');
      const listed = pagesOf();

      const root = mountForTest(
        <ManageWalkthrough holder={holder()} />,
        holder(),
        find('#chEditWalkthrough').nextSibling
      );
      await vi.waitFor(() => expect(fetched).toHaveBeenCalled());
      root.unmount();
      answer();
      // Read after all, so merging them was only a step away
      expect((await readIds.mock.results[0].value).names.size).toBeGreaterThan(0);
      await tick();

      expect(pagesOf()).toEqual(listed);
      expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 4');
    });

    // The merge's ids and the table links both read each game's achievements page
    test("should read each game's achievements page once for the merge and the table links", async () => {
      setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': true });
      answerPagePreviews();
      // A second read would find it kept, so it's the reads that are counted, not the requests
      const reads = vi.spyOn(memoizedFetches, 'get');

      await run();

      // The table links have read the game's achievements, which they count in the total (the fixture's page is cut to
      // the walkthrough's three)
      await vi.waitFor(
        () => expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 3/3'),
        linked
      );
      expect(reads.mock.calls.filter(([key]) => key.includes('/game/Area-86/achievements'))).toHaveLength(1);
    });

    test('should link each row of a shared name by its own id when the table links are turned on live', async () => {
      setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': false });
      const { answer, hold } = holdPreviews();
      answer();

      await run();
      await vi.waitFor(() => expect(achievementRows()).toHaveLength(3));
      // Answered late, as the site does, so the redone merge comes after the links have turned on
      hold();
      await changeSettingLive(settings.staff.walkthrough.manageWalkthrough.clickableTableLinks, true);
      answer();

      await vi.waitFor(
        () => expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 3/3'),
        linked
      );
      expect(linkedIds()).toEqual(['a309445', 'a309453', 'a309449']);
    });

    test('should link each row by its own id when the table links are turned off and on again before a read answers', async () => {
      setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': true });
      const setting = settings.staff.walkthrough.manageWalkthrough.clickableTableLinks;
      const { answer, hold } = holdPreviews();
      answer();

      await run();
      await vi.waitFor(
        () => expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 3/3'),
        linked
      );
      hold();
      const linking = vi.spyOn(tableLinks, 'linkAchievements').mockClear();
      await changeSettingLive(setting, false);
      await changeSettingLive(setting, true);
      // Preact runs the effect that starts the links after a frame, queued ahead of this one: not from the earlier
      // merge's ids, whose rows are gone
      await tick();
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
      expect(linking).not.toHaveBeenCalled();
      answer();

      // Once the read for the links answers, as it would on a fresh load
      await vi.waitFor(
        () => expect(find('#lstWalkthroughAchievementID .total').textContent).toBe('Total records: 3/3'),
        linked
      );
      expect(linkedIds()).toEqual(['a309445', 'a309453', 'a309449']);
    });

    test("should leave the rows sharing a name as the site lists them when their pages' previews can't be read", async () => {
      answerPagePreviews(['29278', '29269']);

      await run();

      // The name no two achievements share is still merged
      await vi.waitFor(() => expect(achievementRows()).toHaveLength(3));
      expect(pagesOf()).toEqual([
        ['Inside the Converter', '2'],
        ['First Steps', '2, 3'],
        ['Inside the Converter', '3']
      ]);
    });

    // Refused signed out and signed in, as Cloudflare does now and then, so the table links' own read of it gets the page
    test("should keep the merge by name, and still link the table, when the game's achievements page can't be read for it", async () => {
      setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': true });
      const previews = answerPagePreviews();
      const pages = vi.mocked(taxFetch.memoizeFetch);
      const answerPages = required(pages.getMockImplementation());
      let refused = 0;
      pages.mockImplementation(async (...args) => {
        if (refused < 2 && args[0].endsWith('/game/Area-86/achievements')) {
          refused += 1;
          throw new Response(null, { status: 403 });
        }
        return answerPages(...args);
      });

      await run();

      await vi.waitFor(
        () => expect(find('#lstWalkthroughAchievementID .total').textContent).toMatch(/^Total records: \d+\/\d+$/),
        linked
      );
      expect(refused).toBe(2);
      // No name is known to be shared, so no page's preview is read for ids
      expect(previews).not.toHaveBeenCalled();
      expect(pagesOf()).toEqual([
        ['Inside the Converter', '2, 3'],
        ['First Steps', '2, 3']
      ]);
      // The total reads x/y even with no row linked, so check the rows themselves
      const rows = [...document.querySelectorAll('#scrolllstWalkthroughAchievementID tr')];
      expect(rows.map((row) => row.querySelector('.c1 a.title')?.textContent.trim())).toEqual([
        'Inside the Converter',
        'First Steps'
      ]);
    });
  });
});
