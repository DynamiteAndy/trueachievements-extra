import { fetchOk } from '@ta-x-fetch';
import { counted, logger } from '@ta-x-lib';
import { getCookie, signedInGamerId } from '@ta-x-site';
import { clickOnEnterOrSpace, hideClass, hideToast, showToast } from '@ta-x-ui';
import { useEffect, useRef, useState } from 'preact/hooks';

import type { ToastMessage } from '@ta-x-ui';

import styles from '../styles';

interface Skipped {
  started: number;
  unknown: number;
}

// The pause between removing one game and the next, a random time in this range so the site isn't sent a burst.
// About as fast as removing them by hand
export const pauseBetweenGames = { min: 3000, max: 5000 };

export const randomPause = (): number =>
  pauseBetweenGames.min + Math.floor(Math.random() * (pauseBetweenGames.max - pauseBetweenGames.min + 1));

const games = (count: number): string => counted(count, 'game');

// The games ticked in the site's multi game mode, which keeps their ids in a hidden field
const selectedGameIds = (): string[] =>
  (document.querySelector<HTMLInputElement>('#txtSelectedGameIDs')?.value ?? '').split(',').filter(Boolean);

// A cell of a game's row in the list, found by its column's header so a hidden or moved column is never misread.
// Undefined for a game not in the list (on another page, or in image view) or a column that isn't shown
const cellShown = (gameId: string, heading: string): string | undefined => {
  const row = document.querySelector(`#chkMultiEdit_${gameId}`)?.closest('tr');
  const header = row?.closest('table')?.rows[0];
  if (!row || !header) {
    return undefined;
  }

  const column = [...header.cells].findIndex((cell) => cell.textContent.trim() === heading);
  return column === -1 ? undefined : row.cells[column]?.textContent.trim();
};

// Only a game the site counts as not started is removed: none of its achievements won ("0 / 10") and no Started date,
// as the site's own Started filter has it. Read from the list on the page, so it costs no request
const sortGames = (ids: string[]): { removable: string[]; skipped: Skipped } => {
  const removable: string[] = [];
  const skipped: Skipped = { started: 0, unknown: 0 };

  for (const id of ids) {
    const achievements = cellShown(id, 'Achievements');
    const started = cellShown(id, 'Started');
    if (achievements === undefined || started === undefined) {
      skipped.unknown++;
    } else if (/^0\s*\//.test(achievements) && started === '') {
      removable.push(id);
    } else {
      skipped.started++;
    }
  }
  return { removable, skipped };
};

// The site removes one game per request (its own Remove sends GameID). It answers a GameIDs list with success but
// removes nothing, so there is no bulk removal
const removeGame = (gameId: string, hashKey: string, gamerId: string): Promise<Response> =>
  fetchOk('/ajaxfunctions.aspx/GameCollection_UpdateGame', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      GameCollection_Data: { HashKey: hashKey, GamerID: gamerId, Field: 'RemoveGame', GameID: gameId }
    })
  });

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// How long to wait for the site to reload the list, and how often to look
export const reloadWait = { timeout: 15000, every: 250 };

// The site answers success to a removal that removed nothing (a game already gone, or no such game), so a game
// only counts as removed once the reloaded list no longer has it. True once the list on show has been replaced
const listReloaded = async (list: Element | null): Promise<boolean> => {
  for (let waited = 0; list?.isConnected && waited < reloadWait.timeout; waited += reloadWait.every) {
    await pause(reloadWait.every);
  }
  return !!list && !list.isConnected;
};

const tickBox = (gameId: string): HTMLInputElement | null =>
  document.querySelector<HTMLInputElement>(`#chkMultiEdit_${gameId}`);

const stillListed = (gameId: string): boolean => tickBox(gameId) !== null;

// Ticks a game again through its own tick box, whose click adds it to the site's selection and count
const tickAgain = (gameId: string): void => {
  const box = tickBox(gameId);
  if (box && !box.checked) {
    box.click();
  }
};

const skippedText = ({ started, unknown }: Skipped): (string | false)[] => [
  started > 0 && `${games(started)} already started left in.`,
  unknown > 0 && `${games(unknown)} that couldn't be checked on this page left in.`
];

const sentence = (parts: (string | false)[]): string => parts.filter(Boolean).join(' ');

// The game a step of the run is on, by its title in the list, or by number when the list doesn't show it
const removingText = (name: string | undefined, step: number, total: number): string =>
  name ? `Removing ${name} (${step} of ${total})` : `Removing game ${step} of ${total}`;

// A failed game by its title when the list showed it, more than one by count
const failedText = (failed: (string | undefined)[]): string | false => {
  if (failed.length === 0) {
    return false;
  }
  const named = (failed.length === 1 && failed[0]) || games(failed.length);
  return `${named} couldn't be removed, try again.`;
};

// How long its toasts other than the progress stay, a little longer than others as they can name games
export const resultShown = { ms: 6000 };

// The multi game Edit values menu's Remove from collection: removes the selected games not started, one
// request per game with a pause between each, then clears the selection and reloads the list through
// the site's own script, ticking again any game that wasn't removed. Unmounted (the setting turned off), it stops
// after the game it's on
export const RemoveGames = () => {
  const [running, setRunning] = useState(false);
  const refreshList = useRef<HTMLAnchorElement>(null);
  // Set at once on a click, so a second click before the next render doesn't start a second run
  const runningRef = useRef(false);
  const unmountedRef = useRef(false);
  // The progress toast on show, taken away if the run is stopped part way
  const progressRef = useRef<ToastMessage | null>(null);

  useEffect(
    () => () => {
      unmountedRef.current = true;
      if (progressRef.current) {
        hideToast(progressRef.current);
      }
    },
    []
  );

  const progress = (text: string, done: number, total: number): void => {
    progressRef.current = showToast({ text, type: 'info', progress: done / total });
  };

  const result = (text: string, type: ToastMessage['type']): void => {
    progressRef.current = null;
    showToast({ text, type, timeoutMs: resultShown.ms });
  };

  const remove = async (): Promise<void> => {
    const ids = selectedGameIds();
    if (ids.length === 0) {
      result('Please select some games to remove', 'warning');
      return;
    }

    const { removable, skipped } = sortGames(ids);
    if (removable.length === 0) {
      result(sentence(['No selected game can be removed.', ...skippedText(skipped)]), 'warning');
      return;
    }

    const hashKey = getCookie('HashKey') ?? '';
    const gamerId = signedInGamerId() ?? '';
    const total = removable.length;
    // Read now, while the list on show has them all
    const names = new Map(removable.map((id) => [id, cellShown(id, 'Title')]));
    // Held now, as Preact empties the ref on unmount: the unmounted check below is then what stops the reload
    const reloadList = refreshList.current;
    const list = document.querySelector(`#chkMultiEdit_${removable[0]}`)?.closest('table') ?? null;
    const answered: string[] = [];
    const failed: string[] = [];

    // One at a time, with a pause between each, so the site isn't sent a burst
    for (const [index, id] of removable.entries()) {
      if (index > 0) {
        await pause(randomPause());
      }
      if (unmountedRef.current) {
        return;
      }
      const text = removingText(names.get(id), index + 1, total);
      progress(text, index, total);
      try {
        await removeGame(id, hashKey, gamerId);
        answered.push(id);
      } catch (error) {
        failed.push(id);
        logger.warn('remove-games', `game ${id} wasn't removed`, error);
      }
      if (unmountedRef.current) {
        return;
      }
      progress(text, index + 1, total);
    }

    if (answered.length > 0) {
      reloadList?.click();
      // Checked against the reloaded list. If it never reloads, the site's answers are all there is to go on
      const reloaded = await listReloaded(list);
      if (unmountedRef.current) {
        return;
      }
      const notRemoved = reloaded ? answered.filter(stillListed) : [];
      for (const id of notRemoved) {
        logger.warn('remove-games', `game ${id} is still in the list after the site answered its removal`);
      }
      failed.push(...notRemoved);
      // The reload cleared the selection, so the games that weren't removed are ticked again to try again
      failed.forEach(tickAgain);
    }

    result(
      sentence([
        `Removed ${total - failed.length} of ${games(total)}.`,
        failedText(failed.map((id) => names.get(id))),
        ...skippedText(skipped)
      ]),
      failed.length > 0 ? 'warning' : 'success'
    );
  };

  return (
    <li class={styles.removeGames}>
      <div class="buttons">
        <a
          class="button"
          href="#"
          role="button"
          title="Remove from collection"
          aria-disabled={running}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (!runningRef.current) {
              runningRef.current = true;
              setRunning(true);
              void remove().finally(() => {
                runningRef.current = false;
                if (!unmountedRef.current) {
                  setRunning(false);
                }
              });
            }
          }}
          onKeyDown={clickOnEnterOrSpace}
        >
          <img src="/images/icons/cancel.png" alt="" width={16} height={16} />
          Remove from collection
        </a>
      </div>
      {/* Hidden by class, as the site's own rule for a link in this menu shows one with only `hidden` */}
      <a
        ref={refreshList}
        class={hideClass}
        href="javascript:GameCollection.ClearSelectedMultiEdit();AJAXList.FilterList('oGameCollection',true)"
      >
        Reload the list
      </a>
    </li>
  );
};
