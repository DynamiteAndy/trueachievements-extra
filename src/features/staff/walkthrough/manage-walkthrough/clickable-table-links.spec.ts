import { memoizedFetches } from '@ta-x-fetch';
import {
  fetchDocumentsThroughMemoizeFetch,
  fetchPagesByUrl,
  find,
  readFixture,
  readFixtureDocument,
  required,
  setHtml
} from '@ta-x-test';

import { walkthroughMarkup } from '../shared';

import { linkAchievements } from './clickable-table-links';

// The rest of its matching is ManageWalkthroughTableLinks' spec, through the page's controller, which merges a name
// listed twice before this runs
describe('staff/walkthrough/manage-walkthrough/clickable-table-links', () => {
  test('should link only the first of two achievement rows sharing a name', async () => {
    fetchDocumentsThroughMemoizeFetch();
    fetchPagesByUrl({
      '/game/Asdivine-Dios/achievements': readFixture(
        '@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html'
      )
    });
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
    const panel = find(walkthroughMarkup.achievementsPanel);
    const [first] = panel.querySelectorAll<HTMLElement>(`${walkthroughMarkup.achievementsTable} .c1`);
    const row = required(first.closest('tr'));
    const copy = row.cloneNode(true) as HTMLTableRowElement;
    required(row.parentElement).append(copy);

    const result = required(
      await linkAchievements(
        panel,
        readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/asdivine-dios.html')
      )
    );

    const firstStep = result.links.filter(({ cell }) => cell.innerText.trim() === 'First Step');
    expect(firstStep.map(({ cell }) => cell)).toEqual([first]);
    expect(result.links.some(({ cell }) => copy.contains(cell))).toBe(false);
  });

  test("should link a name its game's page lists twice to the first, with no other version", async () => {
    fetchDocumentsThroughMemoizeFetch();
    // Area 86's page, which lists "Inside the Converter" twice, as the walkthrough's one game
    fetchPagesByUrl({
      '/game/Asdivine-Dios/achievements': readFixture('@ta-x-test-views/game-achievements/area-86.html')
    });
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
    const panel = find(walkthroughMarkup.achievementsPanel);
    const [first] = panel.querySelectorAll<HTMLElement>(`${walkthroughMarkup.achievementsTable} .c1`);
    required(first.querySelector('a') ?? first).textContent = 'Inside the Converter';

    const result = required(
      await linkAchievements(
        panel,
        readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/asdivine-dios.html')
      )
    );

    const converter = required(result.links.find(({ cell }) => cell === first));
    expect(new URL(converter.href).pathname).toBe('/a309445/inside-the-converter-achievement');
    expect(converter.label).toBeUndefined();
    expect(converter.others).toBeUndefined();
    // The table lists the name, so the second isn't added as missing
    expect(result.missing.map(({ name }) => name)).not.toContain('Inside the Converter');
  });

  test("should add both achievements its game's page names alike when the table lists neither", async () => {
    fetchDocumentsThroughMemoizeFetch();
    // Area 86's page, which lists "Inside the Converter" twice, as the walkthrough's one game
    fetchPagesByUrl({
      '/game/Asdivine-Dios/achievements': readFixture('@ta-x-test-views/game-achievements/area-86.html')
    });
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
    const panel = find(walkthroughMarkup.achievementsPanel);
    const listed = panel.querySelectorAll(`${walkthroughMarkup.achievementsTable} .c1`).length;

    const result = required(
      await linkAchievements(
        panel,
        readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/asdivine-dios.html')
      )
    );

    const converters = result.missing.filter(({ name }) => name === 'Inside the Converter');
    expect(converters.map(({ href }) => new URL(href).pathname)).toEqual([
      '/a309445/inside-the-converter-achievement',
      '/a309449/inside-the-converter-achievement'
    ]);
    expect(result.rows).toBe(listed + result.missing.length);
  });

  test("should read each game's achievements page once, for its achievements and its platforms", async () => {
    fetchDocumentsThroughMemoizeFetch();
    // A second read would find it kept, so it's the reads that are counted, not the requests
    const reads = vi.spyOn(memoizedFetches, 'get');
    fetchPagesByUrl({
      '/game/Asdivine-Dios/achievements': readFixture(
        '@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html'
      )
    });
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');

    await linkAchievements(
      find(walkthroughMarkup.achievementsPanel),
      readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/asdivine-dios.html')
    );

    expect(reads).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('/game/Asdivine-Dios/achievements'));
  });

  test('should fetch no game achievements page for a panel with no table', async () => {
    fetchDocumentsThroughMemoizeFetch();
    const pages = fetchPagesByUrl({});
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
    const panel = find(walkthroughMarkup.achievementsPanel);
    required(panel.querySelector(`${walkthroughMarkup.achievementsTable} table`)).remove();

    const result = await linkAchievements(
      panel,
      readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/asdivine-dios.html')
    );

    expect(result).toBeUndefined();
    expect(pages).not.toHaveBeenCalled();
  });

  describe('a game stack (walkthrough 616: Viva Piñata on Xbox 360 and GFWL)', () => {
    const xbox360 = readFixture('@ta-x-test-views/game-achievements/viva-pinata-for-walkthrough.html');
    const gfwl = readFixture('@ta-x-test-views/game-achievements/viva-pinata-gfwl-for-walkthrough.html');
    const gameInformation = (page: string): string => required(/<aside>[\s\S]*<\/aside>/.exec(page))[0];

    const linkStack = (gfwlPage: string, xbox360Page = xbox360) => {
      fetchDocumentsThroughMemoizeFetch();
      fetchPagesByUrl({ '/game/Viva-Pinata/achievements': xbox360Page, '/game/Viva-Pinata-PC/achievements': gfwlPage });
      setHtml('@ta-x-test-views/staff-manage-walkthrough/viva-pinata-game-stack.html');
      return linkAchievements(
        find(walkthroughMarkup.achievementsPanel),
        readFixtureDocument('@ta-x-test-views/staff-walkthrough-preview/viva-pinata-game-stack.html')
      );
    };

    test("should link each name to the first version's achievement, the other version's beside it", async () => {
      const result = required(await linkStack(gfwl));

      const longevity = required(result.links.find(({ cell }) => cell.innerText.trim() === 'Longevity'));
      expect(new URL(longevity.href).pathname).toBe('/a10475/longevity-achievement');
      expect(longevity.label).toBe('X360');
      expect(longevity.others?.map(({ label, game, href }) => [label, game, new URL(href).pathname])).toEqual([
        ['GFWL', 'Viva Piñata (GFWL)', '/a15305/longevity-achievement']
      ]);
      // The achievement the table doesn't list is missing once, not once per version
      expect(result.missing.map(({ name }) => name)).toEqual(['Challenger']);
    });

    test('should name the version of an achievement only one version has', async () => {
      // Longevity taken off the Xbox 360 page, so only the GFWL version has it
      const longevityEntry = required(/<li[^>]* id="6_6_0"[\s\S]*?<\/li>/.exec(xbox360))[0];
      const result = required(await linkStack(gfwl, xbox360.replace(longevityEntry, '')));

      const longevity = required(result.links.find(({ cell }) => cell.innerText.trim() === 'Longevity'));
      expect(new URL(longevity.href).pathname).toBe('/a15305/longevity-achievement');
      expect(longevity.label).toBe('GFWL');
      expect(longevity.others).toBeUndefined();
      expect(result.missing.map(({ label }) => label)).toEqual(['X360']);
    });

    test('should name the version of both achievements the first version names alike when the table lists neither', async () => {
      const twins = xbox360
        .replaceAll('>Longevity<', '>Twin Test<')
        .replaceAll('>Master Green Fingers<', '>Twin Test<');
      const result = required(await linkStack(gfwl.replaceAll('>Longevity<', '>Twin Test<'), twins));

      const twinTests = result.missing.filter(({ name }) => name === 'Twin Test');
      expect(twinTests.map(({ label, others }) => [label, others.map((other) => other.label)])).toEqual([
        ['X360', ['GFWL']],
        ['X360', []]
      ]);
    });

    test("should label another version with its game's name when its page gives no platform", async () => {
      const result = required(await linkStack(gfwl.replace(gameInformation(gfwl), '')));

      expect(result.links[0].others?.map(({ label }) => label)).toEqual(['Viva Piñata (GFWL)']);
    });

    test('should label another version with each of its platforms, short where it has a short name', async () => {
      // Asdivine Dios's Game Information, on several platforms
      const asdivineDios = readFixture('@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html');
      const result = required(await linkStack(gfwl.replace(gameInformation(gfwl), gameInformation(asdivineDios))));

      expect(result.links[0].others?.map(({ label }) => label)).toEqual(['XBO/XSX|S/Windows']);
    });
  });
});
