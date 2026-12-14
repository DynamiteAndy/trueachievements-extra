import * as taxFetch from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import { settings } from '@ta-x-storage';
import {
  expectAppliesLive,
  find,
  neverFinds,
  readFixture,
  readRecording,
  recordedResponse,
  required,
  setHtml,
  setSettings,
  tick
} from '@ta-x-test';

import { addRemoveGames } from './add-remove-games';
import styles from './styles';

describe('gamer/game-collection/add-remove-games', () => {
  const run = async (): Promise<void> => {
    onTestFinished(addRemoveGames());
    await tick();
  };

  // The fixture's collection is the signed-in gamer's (0, as captures give it)
  const signIn = (gamerId: string): void => {
    vi.spyOn(document, 'cookie', 'get').mockReturnValue(gamerId ? `GamerID=${gamerId}` : '');
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/gamer-game-collection/multi-edit-menu.html');
    signIn('0');
  });

  test.each([
    { name: "on another gamer's collection", gamerId: '52877' },
    { name: 'when signed out', gamerId: '' }
  ])('should not add Remove from collection $name', async ({ gamerId }) => {
    signIn(gamerId);
    setSettings({ 'gamer.gameCollection.removeGames': true });

    await run();

    expect(document.querySelector(`.${styles.removeGames}`)).toBeNull();
  });

  test("should add Remove from collection to the Edit values menu, after the site's information line", async () => {
    setSettings({ 'gamer.gameCollection.removeGames': true });

    await run();

    const menu = find('#btnMultiEditEdit_Options');
    expect([...menu.children].map((item) => item.id || item.className)).toEqual([
      'divMultiEditOptions',
      'information',
      styles.removeGames
    ]);
  });

  test('should add nothing when the Edit values menu never loads', async () => {
    setSettings({ 'gamer.gameCollection.removeGames': true });
    neverFinds('#btnMultiEditEdit_Options > li.information');
    // A feature that throws is only logged, so the log is where a missing menu would show
    const error = vi.spyOn(logger, 'error');

    await run();

    expect(document.querySelector(`.${styles.removeGames}`)).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });

  test('should add a working Remove from collection, sending a removal for a selected game not started', async () => {
    document.body.insertAdjacentHTML('beforeend', readFixture('@ta-x-test-views/gamer-game-collection/list.html'));
    // Cafeteria Nipponica, at 0 / 10 with no Started date in the list fixture
    find<HTMLInputElement>('#txtSelectedGameIDs').value = '12728';
    const fetchOk = vi
      .spyOn(taxFetch, 'fetchOk')
      .mockResolvedValue(
        recordedResponse(required(readRecording('@ta-x-test-views/gamer-game-collection/remove-game.json')[0]))
      );
    // The list reload is a javascript: link, which jsdom can't follow
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      if (!this.getAttribute('href')?.startsWith('javascript:')) {
        this.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      }
    });
    setSettings({ 'gamer.gameCollection.removeGames': true });
    await run();

    find(`.${styles.removeGames} a.button`).click();
    await tick();
    await tick();

    expect(fetchOk).toHaveBeenCalledTimes(1);
    const [url, options] = required(fetchOk.mock.calls[0]);
    expect(url).toBe('/ajaxfunctions.aspx/GameCollection_UpdateGame');
    expect(JSON.parse(options?.body as string)).toMatchObject({
      GameCollection_Data: { GameID: '12728', Field: 'RemoveGame' }
    });
  });

  test('should apply live: on, off and on again from the menu, off giving the page back exactly', async () => {
    setSettings({ 'gamer.gameCollection.removeGames': false });
    await run();

    await expectAppliesLive(settings.gamer.gameCollection.removeGames);
  });
});
