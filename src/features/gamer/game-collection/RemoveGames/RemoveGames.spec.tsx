import * as taxFetch from '@ta-x-fetch';
import {
  find,
  findByText,
  mountForTest,
  pressKey,
  readFixture,
  required,
  setHtml,
  tick,
  useFakeTimers
} from '@ta-x-test';
import { act } from 'preact/test-utils';

import styles from '../styles';

import { pauseBetweenGames, randomPause, reloadWait, RemoveGames } from './RemoveGames';

describe('gamer/game-collection/RemoveGames', () => {
  // In the list fixture: Cafeteria Nipponica and Pocket Clothier at 0 / 10, Metal Gear Solid HD Edition at 32 / 50
  const cafeteria = '12728';
  const pocketClothier = '12766';
  const metalGear = '4142';
  // A game ticked on another page of the list
  const otherPage = '999';

  type Data = Record<string, unknown>;

  // The games the fake site has removed, gone from the list when it reloads
  let removedBySite: string[] = [];

  // The site's removal, answered as the site does. `refuse` answers with an error the calls whose GameID matches it;
  // `ignore` answers success but removes nothing, as the site does for a game already gone
  const answerSite = (
    refuse: (gameId: string) => boolean = () => false,
    ignore: (gameId: string) => boolean = () => false
  ) => {
    const sent: Data[] = [];
    const fetchOk = vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async (url, options) => {
      const data = (JSON.parse(options?.body as string) as { GameCollection_Data: Data }).GameCollection_Data;
      expect(url).toBe('/ajaxfunctions.aspx/GameCollection_UpdateGame');
      sent.push(data);
      if (refuse(data.GameID as string)) {
        throw new Response('', { status: 500 });
      }
      if (!ignore(data.GameID as string)) {
        removedBySite.push(data.GameID as string);
      }
      return new Response(JSON.stringify({ d: null }));
    });
    return { sent, fetchOk };
  };

  const select = (...ids: string[]): void => {
    find<HTMLInputElement>('#txtSelectedGameIDs').value = ids.join(',');
  };
  const mountInMenu = () => {
    const information = find('#btnMultiEditEdit_Options > li.information');
    return mountForTest(<RemoveGames />, required(information.parentNode), information.nextSibling);
  };
  const clickRemove = async (): Promise<void> => {
    find(`.${styles.removeGames} a.button`).click();
    await tick();
    await tick();
  };
  const status = (): string | undefined => document.querySelector(`.${styles.removeGamesStatus}`)?.textContent;
  // Clicking the hidden reload link reloads the list as the site does: a new table, without the games it removed.
  // With `reloads` false the list never reloads
  const refreshClicks = ({ reloads = true } = {}) =>
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      if (!this.getAttribute('href')?.startsWith('javascript:')) {
        this.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      } else if (reloads) {
        const list = find<HTMLTableElement>('table.maintable');
        const reloaded = list.cloneNode(true) as HTMLTableElement;
        for (const id of removedBySite) {
          reloaded.querySelector(`#chkMultiEdit_${id}`)?.closest('tr')?.remove();
        }
        list.replaceWith(reloaded);
      }
    });
  const refreshed = (clicks: ReturnType<typeof refreshClicks>): boolean =>
    clicks.mock.contexts.some(
      (link) =>
        (link as HTMLAnchorElement).getAttribute('href') ===
        "javascript:GameCollection.ClearSelectedMultiEdit();AJAXList.FilterList('oGameCollection',true)"
    );

  beforeEach(() => {
    removedBySite = [];
    setHtml('@ta-x-test-views/gamer-game-collection/multi-edit-menu.html');
    document.body.insertAdjacentHTML('beforeend', readFixture('@ta-x-test-views/gamer-game-collection/list.html'));
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('GamerID=96119; HashKey=abc');
  });

  test("should sit in the Edit values menu under the site's information line, looking like the site's own Remove", () => {
    mountInMenu();

    const item = find(`.${styles.removeGames}`);
    expect(item.previousElementSibling?.classList).toContain('information');
    expect(findByText('a.button', 'Remove from collection', item).title).toBe('Remove from collection');
    expect(item.querySelector('img')?.getAttribute('src')).toBe('/images/icons/cancel.png');
    // In the page from the start, empty, so a screen reader announces its first message as a change
    expect(find(`.${styles.removeGamesStatus}`).getAttribute('role')).toBe('status');
    expect(status()).toBe('');
  });

  test.each(['Enter', ' '])('should run on %j like a button', async (key) => {
    const { fetchOk } = answerSite();
    mountInMenu();

    pressKey(find(`.${styles.removeGames} a.button`), key);
    await tick();
    await tick();

    expect(status()).toBe('Please select some games to remove');
    expect(fetchOk).not.toHaveBeenCalled();
  });

  test('should ask for a selection, sending nothing, when no game is selected', async () => {
    const { fetchOk } = answerSite();
    mountInMenu();

    await clickRemove();

    expect(status()).toBe('Please select some games to remove');
    expect(fetchOk).not.toHaveBeenCalled();
  });

  test('should send nothing when every selected game is started or not in the list', async () => {
    const { fetchOk } = answerSite();
    select(metalGear, otherPage);
    mountInMenu();

    await clickRemove();

    expect(status()).toBe(
      "No selected game can be removed. 1 game already started left in. 1 game that couldn't be checked on this page left in."
    );
    expect(fetchOk).not.toHaveBeenCalled();
  });

  test('should read the Achievements column by its header, whatever its place', async () => {
    const { sent } = answerSite();
    refreshClicks();
    // The Platform column hidden: every column after it moves left
    for (const row of find<HTMLTableElement>('table.maintable').rows) {
      row.cells[2]?.remove();
    }
    select(cafeteria, metalGear);
    mountInMenu();

    await clickRemove();

    expect(sent.map((data) => data.GameID)).toEqual([cafeteria]);
  });

  // The cells of a game's row under the given column headers
  const cellOf = (gameId: string, heading: string): HTMLTableCellElement => {
    const row = required(find(`#chkMultiEdit_${gameId}`).closest('tr'));
    const header = required(row.closest('table')).rows[0];
    return required(row.cells[[...header.cells].findIndex((cell) => cell.textContent.trim() === heading)]);
  };

  test('should leave in a started game with no achievements won, as the site counts it started', async () => {
    const { sent } = answerSite();
    refreshClicks();
    cellOf(pocketClothier, 'Started').textContent = 'Today';
    select(cafeteria, pocketClothier);
    mountInMenu();

    await clickRemove();

    expect(sent.map((data) => data.GameID)).toEqual([cafeteria]);
    expect(status()).toBe('Removed 1 game. 1 game already started left in.');
  });

  test('should leave in a game whose won count only ends in 0, even with no Started date', async () => {
    const { sent } = answerSite();
    refreshClicks();
    cellOf(pocketClothier, 'Achievements').textContent = '10 / 10';
    select(cafeteria, pocketClothier);
    mountInMenu();

    await clickRemove();

    expect(sent.map((data) => data.GameID)).toEqual([cafeteria]);
    expect(status()).toBe('Removed 1 game. 1 game already started left in.');
  });

  test('should leave every game in, sending nothing, when the Started column is hidden', async () => {
    const { fetchOk } = answerSite();
    const table = find<HTMLTableElement>('table.maintable');
    const column = [...table.rows[0].cells].findIndex((cell) => cell.textContent.trim() === 'Started');
    for (const row of table.rows) {
      row.cells[column]?.remove();
    }
    select(cafeteria);
    mountInMenu();

    await clickRemove();

    expect(status()).toBe("No selected game can be removed. 1 game that couldn't be checked on this page left in.");
    expect(fetchOk).not.toHaveBeenCalled();
  });

  test('should remove the games not started one at a time, a random pause apart, then clear the selection and reload the list', async () => {
    useFakeTimers();
    // Halfway through the range: a 4000ms pause, so a fixed pause of either bound would fail
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const { sent } = answerSite();
    const clicks = refreshClicks();
    select(cafeteria, metalGear, pocketClothier, otherPage);
    mountInMenu();

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([{ HashKey: 'abc', GamerID: '96119', Field: 'RemoveGame', GameID: cafeteria }]);
    expect(status()).toBe('Removing 2 games... 1 of 2 done');

    await vi.advanceTimersByTimeAsync(3999);
    expect(sent).toHaveLength(1);
    expect(refreshed(clicks)).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(sent.map((data) => data.GameID)).toEqual([cafeteria, pocketClothier]);
    expect(status()).toBe(
      "Removed 2 games. 1 game already started left in. 1 game that couldn't be checked on this page left in."
    );
    expect(refreshed(clicks)).toBe(true);
  });

  test('should go on to the next game when the site refuses one, and count it', async () => {
    useFakeTimers();
    const { sent } = answerSite((gameId) => gameId === cafeteria);
    refreshClicks();
    select(cafeteria, pocketClothier);
    mountInMenu();

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(0);
    // A refused game still counts as done while the next is being removed
    expect(status()).toBe('Removing 2 games... 1 of 2 done');

    await vi.advanceTimersByTimeAsync(pauseBetweenGames.max);
    expect(sent.map((data) => data.GameID)).toEqual([cafeteria, pocketClothier]);
    expect(status()).toBe("Removed 1 game. 1 game couldn't be removed, try again.");
  });

  test.each([
    [0, pauseBetweenGames.min],
    [0.5, 4000],
    [0.9999, pauseBetweenGames.max]
  ])('should pause a random time between games (random %s → %sms)', (random, expected) => {
    vi.spyOn(Math, 'random').mockReturnValue(random);
    expect(randomPause()).toBe(expected);
  });

  test('should count a game the site refuses, and not reload the list when nothing was removed', async () => {
    answerSite(() => true);
    const clicks = refreshClicks();
    select(cafeteria);
    mountInMenu();

    await clickRemove();
    await tick();

    expect(status()).toBe("1 game couldn't be removed, try again.");
    expect(refreshed(clicks)).toBe(false);
  });

  test('should count a game still in the reloaded list as not removed, though the site answered success', async () => {
    useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    answerSite(undefined, (gameId) => gameId === pocketClothier);
    refreshClicks();
    select(cafeteria, pocketClothier);
    mountInMenu();

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(pauseBetweenGames.max);

    expect(status()).toBe("Removed 1 game. 1 game couldn't be removed, try again.");
  });

  test("should go by the site's answers when the list never reloads, once it has waited for it", async () => {
    useFakeTimers();
    answerSite(undefined, () => true);
    refreshClicks({ reloads: false });
    select(cafeteria);
    mountInMenu();

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(reloadWait.timeout - reloadWait.every);
    expect(status()).toBe('Removing 1 game... 1 of 1 done');

    await vi.advanceTimersByTimeAsync(reloadWait.every);
    expect(status()).toBe('Removed 1 game.');
  });

  test('should show its progress while removing', async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockReturnValue(new Promise(() => undefined));
    select(cafeteria, pocketClothier);
    mountInMenu();

    await clickRemove();

    expect(status()).toBe('Removing 2 games... 0 of 2 done');
  });

  test('should stop after the game it is on when unmounted (the setting turned off), sending no more and not reloading', async () => {
    useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { sent } = answerSite();
    const clicks = refreshClicks();
    select(cafeteria, pocketClothier);
    const root = mountInMenu();

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toHaveLength(1);

    await act(() => root.unmount());
    await vi.advanceTimersByTimeAsync(pauseBetweenGames.max * 2);

    expect(sent.map((data) => data.GameID)).toEqual([cafeteria]);
    expect(refreshed(clicks)).toBe(false);
  });

  test('should not reload the list when unmounted while its last game is being removed', async () => {
    let answer: (response: Response) => void = () => undefined;
    vi.spyOn(taxFetch, 'fetchOk').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      })
    );
    const clicks = refreshClicks();
    select(cafeteria);
    const root = mountInMenu();

    await clickRemove();
    await act(() => root.unmount());
    answer(new Response(JSON.stringify({ d: null })));
    await tick();
    await tick();

    expect(refreshed(clicks)).toBe(false);
  });

  test('should start one run however many times it is clicked while removing', async () => {
    useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { sent } = answerSite();
    refreshClicks();
    select(cafeteria, pocketClothier);
    mountInMenu();

    const button = find(`.${styles.removeGames} a.button`);
    button.click();
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    button.click();
    await vi.advanceTimersByTimeAsync(pauseBetweenGames.max * 2);

    expect(sent.map((data) => data.GameID)).toEqual([cafeteria, pocketClothier]);
    expect(status()).toBe('Removed 2 games.');
  });
});
