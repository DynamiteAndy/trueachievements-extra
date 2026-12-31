import * as taxFetch from '@ta-x-fetch';
import {
  find,
  findByText,
  mountForTest,
  pressKey,
  readFixture,
  readRecording,
  recordedResponse,
  required,
  setHtml,
  tick,
  useFakeTimers
} from '@ta-x-test';
import { toastMessage } from '@ta-x-ui';
import { act } from 'preact/test-utils';

import styles from '../styles';

import { pauseBetweenGames, randomPause, reloadWait, RemoveGames, resultShown } from './RemoveGames';

describe('gamer/game-collection/RemoveGames', () => {
  // In the list fixture: Cafeteria Nipponica and Pocket Clothier at 0 / 10, Metal Gear Solid HD Edition at 32 / 50
  const cafeteria = '12728';
  const pocketClothier = '12766';
  const metalGear = '4142';
  // A game ticked on another page of the list
  const otherPage = '999';
  // The site's answer to a removal, recorded removing a game
  const removal = required(readRecording('@ta-x-test-views/gamer-game-collection/remove-game.json')[0]);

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
      return recordedResponse(removal);
    });
    return { sent, fetchOk };
  };

  const tickBox = (id: string) => document.querySelector<HTMLInputElement>(`#chkMultiEdit_${id}`);
  // Ticks the games as the site does: their ids in its hidden field, and their tick boxes when the list shows them
  const select = (...ids: string[]): void => {
    find<HTMLInputElement>('#txtSelectedGameIDs').value = ids.join(',');
    for (const id of ids) {
      const box = tickBox(id);
      if (box) {
        box.checked = true;
      }
    }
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
  // The toast's message as it stands
  const toast = () => toastMessage.value;
  const result = (text: string, type: 'success' | 'warning') => ({ text, type, timeoutMs: resultShown.ms });
  const warning = (text: string) => result(text, 'warning');
  const removing = (text: string, progress: number) => ({ text, type: 'info', progress });
  // Clicking the hidden reload link clears the selection and reloads the list as the site does: a new table, nothing
  // ticked, without the games it removed. With `reloads` false the list never reloads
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
        for (const box of reloaded.querySelectorAll<HTMLInputElement>('input.multiedit')) {
          box.checked = false;
        }
        find<HTMLInputElement>('#txtSelectedGameIDs').value = '';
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
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('GamerID=12345; HashKey=abc');
  });

  test("should sit in the Edit values menu under the site's information line, looking like the site's own Remove", () => {
    mountInMenu();

    const item = find(`.${styles.removeGames}`);
    expect(item.previousElementSibling?.classList).toContain('information');
    expect(findByText('a.button', 'Remove from collection', item).title).toBe('Remove from collection');
    expect(item.querySelector('img')?.getAttribute('src')).toBe('/images/icons/cancel.png');
    // Nothing to say until it is used
    expect(toast()).toBeNull();
  });

  // The site's menu lays out every link directly in an item, which would leave the reload link an unseen Tab stop
  test('should show its button only, hiding the reload link from the keyboard too', () => {
    setHtml('@ta-x-test-views/gamer-game-collection/story-games-multi-edit.html', { styles: true });
    mountInMenu();

    const shown = [...document.querySelectorAll<HTMLElement>(`.${styles.removeGames} a`)].filter(
      (link) => getComputedStyle(link).display !== 'none'
    );
    expect(shown.map((link) => link.title)).toEqual(['Remove from collection']);
  });

  test.each(['Enter', ' '])('should run on %j like a button', async (key) => {
    const { fetchOk } = answerSite();
    mountInMenu();

    pressKey(find(`.${styles.removeGames} a.button`), key);
    await tick();
    await tick();

    expect(toast()).toEqual(warning('Please select some games to remove'));
    expect(fetchOk).not.toHaveBeenCalled();
  });

  test('should ask for a selection, sending nothing, when no game is selected', async () => {
    const { fetchOk } = answerSite();
    mountInMenu();

    await clickRemove();

    expect(toast()).toEqual(warning('Please select some games to remove'));
    expect(fetchOk).not.toHaveBeenCalled();
  });

  test('should send nothing when every selected game is started or not in the list', async () => {
    const { fetchOk } = answerSite();
    select(metalGear, otherPage);
    mountInMenu();

    await clickRemove();

    expect(toast()).toEqual(
      warning(
        "No selected game can be removed. 1 game already started left in. 1 game that couldn't be checked on this page left in."
      )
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
    expect(toast()).toEqual(result('Removed 1 of 1 game. 1 game already started left in.', 'success'));
  });

  test('should leave in a game whose won count only ends in 0, even with no Started date', async () => {
    const { sent } = answerSite();
    refreshClicks();
    cellOf(pocketClothier, 'Achievements').textContent = '10 / 10';
    select(cafeteria, pocketClothier);
    mountInMenu();

    await clickRemove();

    expect(sent.map((data) => data.GameID)).toEqual([cafeteria]);
    expect(toast()).toEqual(result('Removed 1 of 1 game. 1 game already started left in.', 'success'));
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

    expect(toast()).toEqual(
      warning("No selected game can be removed. 1 game that couldn't be checked on this page left in.")
    );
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
    const button = find(`.${styles.removeGames} a.button`);
    expect(button.getAttribute('aria-disabled')).toBe('false');

    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([{ HashKey: 'abc', GamerID: '12345', Field: 'RemoveGame', GameID: cafeteria }]);
    // Sent as the site's own removal is, field for field
    const siteData = (JSON.parse(required(removal.requestBody)) as { GameCollection_Data: Data }).GameCollection_Data;
    expect(Object.keys(sent[0])).toEqual(Object.keys(siteData));
    // The bar shows the first game answered
    expect(toast()).toEqual(removing('Removing Cafeteria Nipponica (1 of 2)', 0.5));
    expect(button.getAttribute('aria-disabled')).toBe('true');

    await vi.advanceTimersByTimeAsync(3999);
    expect(sent).toHaveLength(1);
    expect(refreshed(clicks)).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    expect(sent.map((data) => data.GameID)).toEqual([cafeteria, pocketClothier]);
    expect(toast()).toEqual(
      result(
        "Removed 2 of 2 games. 1 game already started left in. 1 game that couldn't be checked on this page left in.",
        'success'
      )
    );
    expect(refreshed(clicks)).toBe(true);
    expect(button.getAttribute('aria-disabled')).toBe('false');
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
    expect(toast()).toEqual(removing('Removing Cafeteria Nipponica (1 of 2)', 0.5));

    await vi.advanceTimersByTimeAsync(pauseBetweenGames.max);
    expect(sent.map((data) => data.GameID)).toEqual([cafeteria, pocketClothier]);
    expect(toast()).toEqual(
      result("Removed 1 of 2 games. Cafeteria Nipponica couldn't be removed, try again.", 'warning')
    );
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

    expect(toast()).toEqual(
      result("Removed 0 of 1 game. Cafeteria Nipponica couldn't be removed, try again.", 'warning')
    );
    expect(refreshed(clicks)).toBe(false);
    // Nothing reloaded, so the selection is as it was
    expect(find<HTMLInputElement>(`#chkMultiEdit_${cafeteria}`).checked).toBe(true);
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

    expect(toast()).toEqual(result("Removed 1 of 2 games. Pocket Clothier couldn't be removed, try again.", 'warning'));
    // Ticked again in the reloaded list, through its tick box as the site's own click would
    expect(find<HTMLInputElement>(`#chkMultiEdit_${pocketClothier}`).checked).toBe(true);
    expect(tickBox(cafeteria)).toBeNull();
  });

  test('should tick a game the site refused again once the list has reloaded, leaving the others as the site left them', async () => {
    useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    answerSite((gameId) => gameId === cafeteria);
    refreshClicks();
    select(cafeteria, pocketClothier, metalGear);
    mountInMenu();
    const clicked: string[] = [];
    const listening = new AbortController();
    onTestFinished(() => listening.abort());
    document.addEventListener(
      'click',
      (event) => {
        if (event.target instanceof HTMLInputElement) {
          clicked.push(event.target.id);
        }
      },
      { signal: listening.signal }
    );

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(pauseBetweenGames.max);

    expect(toast()).toEqual(
      result(
        "Removed 1 of 2 games. Cafeteria Nipponica couldn't be removed, try again. 1 game already started left in.",
        'warning'
      )
    );
    expect(clicked).toEqual([`chkMultiEdit_${cafeteria}`]);
    expect(find<HTMLInputElement>(`#chkMultiEdit_${cafeteria}`).checked).toBe(true);
    expect(find<HTMLInputElement>(`#chkMultiEdit_${metalGear}`).checked).toBe(false);
  });

  test("should go by the site's answers when the list never reloads, once it has waited for it", async () => {
    useFakeTimers();
    answerSite(undefined, () => true);
    refreshClicks({ reloads: false });
    select(cafeteria);
    mountInMenu();

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(reloadWait.timeout - reloadWait.every);
    expect(toast()).toEqual(removing('Removing Cafeteria Nipponica (1 of 1)', 1));

    await vi.advanceTimersByTimeAsync(reloadWait.every);
    expect(toast()).toEqual(result('Removed 1 of 1 game.', 'success'));
  });

  test('should show its progress while removing', async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockReturnValue(new Promise(() => undefined));
    select(cafeteria, pocketClothier);
    mountInMenu();

    await clickRemove();

    expect(toast()).toEqual(removing('Removing Cafeteria Nipponica (1 of 2)', 0));
  });

  test('should number the games when the list shows no titles', async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockReturnValue(new Promise(() => undefined));
    const table = find<HTMLTableElement>('table.maintable');
    const column = [...table.rows[0].cells].findIndex((cell) => cell.textContent.trim() === 'Title');
    for (const row of table.rows) {
      row.cells[column]?.remove();
    }
    select(cafeteria, pocketClothier);
    mountInMenu();

    await clickRemove();

    expect(toast()).toEqual(removing('Removing game 1 of 2', 0));
  });

  test('should count the games that could not be removed when more than one', async () => {
    useFakeTimers();
    answerSite(() => true);
    refreshClicks();
    select(cafeteria, pocketClothier);
    mountInMenu();

    find(`.${styles.removeGames} a.button`).click();
    await vi.advanceTimersByTimeAsync(pauseBetweenGames.max);

    expect(toast()).toEqual(result("Removed 0 of 2 games. 2 games couldn't be removed, try again.", 'warning'));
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
    // Its progress toast goes with it
    expect(toast()).toBeNull();
  });

  test('should leave its result showing when unmounted after the run', async () => {
    answerSite();
    refreshClicks();
    select(cafeteria);
    const root = mountInMenu();

    await clickRemove();
    await tick();
    await act(() => root.unmount());

    expect(toast()).toEqual(result('Removed 1 of 1 game.', 'success'));
  });

  test("should leave another feature's toast showing when unmounted part way", async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockReturnValue(new Promise(() => undefined));
    select(cafeteria);
    const root = mountInMenu();

    await clickRemove();
    toastMessage.value = { text: 'Reload the page', type: 'info' };
    await act(() => root.unmount());

    expect(toast()).toEqual({ text: 'Reload the page', type: 'info' });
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
    answer(recordedResponse(removal));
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
    expect(toast()).toEqual(result('Removed 2 of 2 games.', 'success'));

    // The run over, the button works again
    button.click();
    expect(toast()).toEqual(warning('Please select some games to remove'));
  });
});
