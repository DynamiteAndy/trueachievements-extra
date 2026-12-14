import * as taxFetch from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import { isAppliedLive, settings } from '@ta-x-storage';
import {
  changeSettingLive,
  fetchDocumentsThroughMemoizeFetch,
  fetchPagesByUrl,
  find,
  mountForTest,
  readFixture,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  useFakeTimers
} from '@ta-x-test';

import { answerPagePreviews, area86Pages } from '../../shared/achievement-ids.spec-helpers';
import { ManageWalkthrough } from '../ManageWalkthrough';
import styles from '../styles';

// Through the page's controller, which renders the table links with the panels it holds
describe('ManageWalkthroughTableLinks', () => {
  const cells = (list: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(`#${list} .c1`)];
  const links = (list: string): string[] =>
    cells(list).map((cell) => {
      const link = cell.querySelector('a');
      return link ? `${link.textContent.trim()} -> ${link.pathname}${link.hash}` : cell.textContent.trim();
    });
  const holder = (): HTMLElement => find('#divWalkthroughHolder');
  const total = (): string => find('#lstWalkthroughAchievementID .total').textContent;

  const mountController = () =>
    mountForTest(<ManageWalkthrough holder={holder()} />, holder(), find('#chEditWalkthrough').nextSibling);

  const fetchPages = () =>
    fetchPagesByUrl({
      'walkthroughpreview.aspx?walkthroughid=3567': readFixture(
        '@ta-x-test-views/staff-walkthrough-preview/for-walkthrough-selected.html'
      ),
      '/game/Asdivine-Dios/achievements': readFixture('@ta-x-test-views/game-achievements/asdivine-dios.html')
    });

  beforeEach(() => {
    fetchDocumentsThroughMemoizeFetch();
    setHtml('@ta-x-test-views/staff-manage-walkthrough/walkthrough-selected.html');
    // The fixture's links are stripped to #: the site's are postbacks carrying the walkthrough id
    find('#lstWalkthroughIDselectedrow a').setAttribute('href', "javascript:Postback('lstWalkthroughIDE','3567')");
  });

  // The controller has moved its panels, so its effects have run
  const panelsMoved = () =>
    vi.waitFor(() =>
      expect(required(find('#chWalkthroughGames').parentElement)).toHaveExactClasses([
        styles.manageWalkthroughContainer
      ])
    );

  test('should apply live: on, off and on again from the menu, off giving the tables back exactly', async () => {
    const setting = settings.staff.walkthrough.manageWalkthrough.clickableTableLinks;
    setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': false });
    const memoizeFetch = fetchPages();

    const root = mountController();
    await panelsMoved();
    const off = holder().innerHTML;

    expect(memoizeFetch).not.toHaveBeenCalled();
    expect(links('scrolllstWalkthroughGames')).toEqual(['Asdivine Dios']);
    expect(isAppliedLive(setting)).toBe(true);

    await changeSettingLive(setting, true);
    await vi.waitFor(() => expect(total()).toBe('Total records: 20/4'));
    expect(links('scrolllstWalkthroughGames')).toEqual(['Asdivine Dios -> /game/Asdivine-Dios']);
    const on = holder().innerHTML;

    await changeSettingLive(setting, false);
    expect(holder().innerHTML).toBe(off);

    await changeSettingLive(setting, true);
    await vi.waitFor(() => expect(total()).toBe('Total records: 20/4'));
    expect(holder().innerHTML).toBe(on);

    root.unmount();
    expect(isAppliedLive(setting)).toBe(false);
  });

  describe('when enabled', () => {
    beforeEach(() => {
      setSettings({ 'staff.walkthrough.manageWalkthrough.clickableTableLinks': true });
      fetchPages();
    });

    test('should link the achievements to their achievement pages', async () => {
      mountController();

      await vi.waitFor(() =>
        expect(links('scrolllstWalkthroughAchievementID').slice(0, 3)).toEqual([
          'First Step -> /a274842/first-step-achievement',
          'All for One, One for All -> /a274843/all-for-one-one-for-all-achievement',
          'Bronze Honors -> /a274844/bronze-honors-achievement'
        ])
      );
      // Drawn as the achievements page draws it
      expect(find('a', cells('scrolllstWalkthroughAchievementID')[0])).toHaveExactClasses(['title']);
    });

    // A long list comes in across the parser's pauses: the preview and the games' achievements can be back before the
    // list's total, and so before the merge
    test('should count and portal into the merged list when its total turns up after the preview', async () => {
      const [first] = [...document.querySelectorAll<HTMLTableRowElement>('#scrolllstWalkthroughAchievementID tr')];
      const copy = first.cloneNode(true) as HTMLTableRowElement;
      find('.c2', copy).textContent = '7';
      required(first.parentElement).append(copy);
      const totalCell = find('#lstWalkthroughAchievementID .total');
      // As live, the total counts every row the site sent, the copy included (the fixture's list is cut short)
      totalCell.textContent = 'Total records: 4';
      const totalParent = required(totalCell.parentElement);
      totalCell.remove();

      useFakeTimers();
      const root = mountController();
      await vi.waitFor(() =>
        expect(links('scrolllstWalkthroughGames')).toEqual(['Asdivine Dios -> /game/Asdivine-Dios'])
      );
      // Time enough for links started on the preview to finish: they mustn't start before the list's total
      await vi.advanceTimersByTimeAsync(1000);

      totalParent.append(totalCell);

      await vi.waitFor(() => expect(totalCell.textContent).toBe('Total records: 3/4'));
      root.unmount();
      expect(totalCell.textContent).toBe('Total records: 4');
    });

    test('should add the achievements the walkthrough is missing, with no page', async () => {
      mountController();

      await vi.waitFor(() => expect(total()).toBe('Total records: 20/4'));
      const rows = [...document.querySelectorAll('#scrolllstWalkthroughAchievementID tr')];
      const added = rows[rows.length - 1];
      // The row's cells are ManageWalkthroughAchievementRow's own spec
      expect(rows).toHaveLength(4);
      const link = find<HTMLAnchorElement>('.c1 a.title', added);
      expect(`${link.pathname}${link.hash}`).toBe('/a274848/damage-dealer-achievement');
      expect(find('.c1', added).textContent.trim()).toBe('Damage Dealer');
    });

    test("should warn under our name and leave the tables as they were when the preview can't be fetched", async () => {
      vi.mocked(taxFetch.memoizeFetch).mockRejectedValue(new Response(null, { status: 500 }));
      const warn = vi.spyOn(logger, 'warn');

      mountController();

      await vi.waitFor(() =>
        expect(warn).toHaveBeenCalledWith(
          'manage-walkthrough',
          "the walkthrough's preview couldn't be read",
          expect.any(Response)
        )
      );
      expect(links('scrolllstWalkthroughGames')).toEqual(['Asdivine Dios']);
      expect(total()).toBe('Total records: 20');
    });

    test('should still link the games and the gamers when the achievements panel has no table', async () => {
      find('#scrolllstWalkthroughAchievementID table').remove();
      const logError = vi.spyOn(logger, 'error');

      mountController();

      await vi.waitFor(() =>
        expect(links('scrolllstWalkthroughGames')).toEqual(['Asdivine Dios -> /game/Asdivine-Dios'])
      );
      expect(links('scrolllstWalkthroughGamers')).toContain('Gamer 2 -> /gamer/Gamer+2');
      // The achievements give up quietly, rather than failing on the missing table
      expect(logError).not.toHaveBeenCalled();
      expect(total()).toBe('Total records: 20');
    });

    test('should link the games and the gamers listed on the preview', async () => {
      mountController();

      await vi.waitFor(() =>
        expect(links('scrolllstWalkthroughGames')).toEqual(['Asdivine Dios -> /game/Asdivine-Dios'])
      );
      // The preview's own link, with its attributes
      expect(find('a', cells('scrolllstWalkthroughGames')[0])).toHaveExactClasses(['gamelink']);
      expect(links('scrolllstWalkthroughGamers')).toEqual([
        'Gamer 1',
        'Gamer 2 -> /gamer/Gamer+2',
        'Gamertag -> /gamer/Gamertag'
      ]);
    });

    test('should give games sharing a name a link each', async () => {
      // Rows with nothing else to tell them apart (no id or link, and not in the preview's order): the fixture's game
      // row copied, and the preview's game link copied to point at a second game of the same name
      const [row] = cells('scrolllstWalkthroughGames');
      const gameRow = required(row.closest('tr'));
      required(gameRow.parentElement).append(gameRow.cloneNode(true));

      const preview = readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/for-walkthrough-selected.html');
      const gameLink = find<HTMLAnchorElement>('.walkthroughsummary .games a.gamelink', preview);
      const otherGame = gameLink.cloneNode(true) as HTMLAnchorElement;
      otherGame.setAttribute('href', '/game/Asdivine-Dios-2');
      gameLink.after(otherGame);
      fetchPagesByUrl({
        'walkthroughpreview.aspx?walkthroughid=3567': preview.documentElement.outerHTML,
        '/game/Asdivine-Dios/achievements': readFixture('@ta-x-test-views/game-achievements/asdivine-dios.html'),
        '/game/Asdivine-Dios-2/achievements': readFixture('@ta-x-test-views/game-achievements/asdivine-dios.html')
      });

      mountController();

      await vi.waitFor(() =>
        expect(links('scrolllstWalkthroughGames')).toEqual([
          'Asdivine Dios -> /game/Asdivine-Dios',
          'Asdivine Dios -> /game/Asdivine-Dios-2'
        ])
      );
    });

    // A game stack (walkthrough 616: Viva Piñata's Xbox 360 and GFWL versions): the same achievement names on each
    // version's page, under ids of its own
    test("should link a stack's achievements to the first version, named with its version, then the other's in brackets after a comma", async () => {
      setHtml('@ta-x-test-views/staff-manage-walkthrough/viva-pinata-game-stack.html');
      find('#lstWalkthroughIDselectedrow a').setAttribute('href', "javascript:Postback('lstWalkthroughIDE','616')");
      fetchPagesByUrl({
        'walkthroughpreview.aspx?walkthroughid=616': readFixture(
          '@ta-x-test-views/staff-walkthrough-preview/viva-pinata-game-stack.html'
        ),
        '/game/Viva-Pinata/achievements': readFixture('@ta-x-test-views/game-achievements/viva-pinata.html'),
        '/game/Viva-Pinata-PC/achievements': readFixture(
          '@ta-x-test-views/game-achievements/viva-pinata-gfwl-for-walkthrough.html'
        )
      });
      const versions = (cell: HTMLElement): string[] =>
        [...cell.querySelectorAll<HTMLAnchorElement>('a')].map(
          (link) => `${link.textContent.trim()} -> ${link.pathname} (${link.title})`
        );

      mountController();

      // The missing achievement is added once, not once per version
      await vi.waitFor(() => expect(total()).toBe('Total records: 50/5'));
      const [first, , , , added] = cells('scrolllstWalkthroughAchievementID');
      expect(first.textContent).toBe('Longevity (X360), (GFWL)');
      expect(versions(first)).toEqual([
        'Longevity (X360) -> /a10475/longevity-achievement ()',
        '(GFWL) -> /a15305/longevity-achievement (Viva Piñata (GFWL))'
      ]);
      // The other versions kept whole, after the name's link
      expect([...first.children].map((child) => child.className)).toEqual([
        'title',
        styles.manageWalkthroughOtherVersions
      ]);
      expect(versions(added)).toEqual([
        'Challenger (X360) -> /a10483/challenger-achievement ()',
        '(GFWL) -> /a15310/challenger-achievement (Viva Piñata (GFWL))'
      ]);
    });

    test('should give the tables back as they were once unmounted', async () => {
      const before = holder().innerHTML;

      const root = mountController();
      await vi.waitFor(() => expect(total()).toBe('Total records: 20/4'));
      expect(links('scrolllstWalkthroughGames')).toEqual(['Asdivine Dios -> /game/Asdivine-Dios']);
      root.unmount();

      expect(holder().innerHTML).toBe(before);
    });

    // Area 86's walkthrough (4543): the game names two achievements "Inside the Converter", one on page 2 and one on
    // page 3; First Steps is on both pages
    describe('with two achievements sharing a name', () => {
      beforeEach(() => {
        fetchPagesByUrl(area86Pages());
        setHtml('@ta-x-test-views/staff-manage-walkthrough/same-name-achievements.html');
      });

      test('should link each row to the achievement its page has, by its id', async () => {
        answerPagePreviews();

        mountController();

        await vi.waitFor(() => expect(total()).toBe('Total records: 3/3'));
        expect(links('scrolllstWalkthroughAchievementID')).toEqual([
          'Inside the Converter -> /a309445/inside-the-converter-achievement',
          'First Steps -> /a309453/first-steps-achievement',
          'Inside the Converter -> /a309449/inside-the-converter-achievement'
        ]);
      });

      // No live walkthrough is known to have one: a second version of Area 86, its page the capture's with ids of its own
      test("should give each of a stack's same-named achievements the other version's of the same place, not add it as missing", async () => {
        answerPagePreviews();
        const preview = readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/same-name-achievements.html');
        const gameLink = find<HTMLAnchorElement>('.walkthroughsummary .games a.gamelink', preview);
        const otherVersion = gameLink.cloneNode(true) as HTMLAnchorElement;
        otherVersion.setAttribute('href', '/game/Area-86-PC');
        gameLink.after(otherVersion);
        fetchPagesByUrl({
          'walkthroughpreview.aspx?walkthroughid=4543': preview.documentElement.outerHTML,
          '/game/Area-86/achievements': readFixture('@ta-x-test-views/game-achievements/area-86.html'),
          '/game/Area-86-PC/achievements': readFixture('@ta-x-test-views/game-achievements/area-86.html').replaceAll(
            '/a3094',
            '/a4094'
          )
        });
        const versions = (cell: HTMLElement): string[] =>
          [...cell.querySelectorAll<HTMLAnchorElement>('a')].map((link) => link.pathname);

        mountController();

        await vi.waitFor(() => expect(total()).toBe('Total records: 3/3'));
        const [firstConverter, , secondConverter] = cells('scrolllstWalkthroughAchievementID');
        expect(versions(firstConverter)).toEqual([
          '/a309445/inside-the-converter-achievement',
          '/a409445/inside-the-converter-achievement'
        ]);
        expect(versions(secondConverter)).toEqual([
          '/a309449/inside-the-converter-achievement',
          '/a409449/inside-the-converter-achievement'
        ]);
      });

      // As though the walkthrough covered only page 3's: page 2's row gone, as the site would list it
      test('should link a name the table lists once to the achievement its page has, and list the other as missing', async () => {
        answerPagePreviews();
        find('#scrolllstWalkthroughAchievementID tr').remove();
        find('#lstWalkthroughAchievementID .total').textContent = 'Total records: 3';

        mountController();

        await vi.waitFor(() => expect(total()).toBe('Total records: 2/3'));
        expect(links('scrolllstWalkthroughAchievementID')).toEqual([
          'First Steps -> /a309453/first-steps-achievement',
          'Inside the Converter -> /a309449/inside-the-converter-achievement',
          // Not in the walkthrough, so added as missing
          'Inside the Converter -> /a309445/inside-the-converter-achievement'
        ]);
      });

      test("should link neither row of the name when its pages' previews can't be read", async () => {
        answerPagePreviews(['29278', '29269']);

        mountController();

        await vi.waitFor(() => expect(total()).toBe('Total records: 3/3'));
        expect(links('scrolllstWalkthroughAchievementID')).toEqual([
          // Which of the two each is can't be told, so neither is linked, nor listed as missing
          'Inside the Converter',
          'First Steps -> /a309453/first-steps-achievement',
          'Inside the Converter'
        ]);
      });

      test("should link neither row of the name when only one of its pages' previews can be read", async () => {
        answerPagePreviews(['29269']);

        mountController();

        await vi.waitFor(() => expect(total()).toBe('Total records: 3/3'));
        expect(links('scrolllstWalkthroughAchievementID')).toEqual([
          // Page 2's alone can't say which the other row is, so neither is linked, nor listed as missing
          'Inside the Converter',
          'First Steps -> /a309453/first-steps-achievement',
          'Inside the Converter'
        ]);
      });
    });
  });
});
