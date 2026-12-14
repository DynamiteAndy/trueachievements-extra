import { fetchOk } from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import { getCookie, signedInGamerId } from '@ta-x-site';
import { clickOnEnterOrSpace } from '@ta-x-ui';
import { useEffect, useRef, useState } from 'preact/hooks';

import styles from '../styles';

type Status =
  | { kind: 'idle' }
  | { kind: 'none-selected' }
  | { kind: 'none-removable'; skipped: Skipped }
  | { kind: 'removing'; done: number; total: number }
  | { kind: 'finished'; removed: number; failed: number; skipped: Skipped };

interface Skipped {
  started: number;
  unknown: number;
}

// The pause between removing one game and the next, a random time in this range so the site isn't sent a burst.
// About as fast as removing them by hand
export const pauseBetweenGames = { min: 3000, max: 5000 };

export const randomPause = (): number =>
  pauseBetweenGames.min + Math.floor(Math.random() * (pauseBetweenGames.max - pauseBetweenGames.min + 1));

const games = (count: number): string => `${count} game${count === 1 ? '' : 's'}`;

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

const stillListed = (gameId: string): boolean => document.querySelector(`#chkMultiEdit_${gameId}`) !== null;

const skippedText = ({ started, unknown }: Skipped): (string | false)[] => [
  started > 0 && `${games(started)} already started left in.`,
  unknown > 0 && `${games(unknown)} that couldn't be checked on this page left in.`
];

const statusText = (status: Status): string => {
  switch (status.kind) {
    case 'idle':
      return '';
    case 'none-selected':
      return 'Please select some games to remove';
    case 'none-removable':
      return ['No selected game can be removed.', ...skippedText(status.skipped)].filter(Boolean).join(' ');
    case 'removing':
      return `Removing ${games(status.total)}... ${status.done} of ${status.total} done`;
    case 'finished':
      return [
        status.removed > 0 && `Removed ${games(status.removed)}.`,
        status.failed > 0 && `${games(status.failed)} couldn't be removed, try again.`,
        ...skippedText(status.skipped)
      ]
        .filter(Boolean)
        .join(' ');
  }
};

// The multi game Edit values menu's Remove from collection: removes the selected games not started, one
// request per game with a pause between each, then clears the selection and reloads the list through
// the site's own script. Unmounted (the setting turned off), it stops after the game it's on
export const RemoveGames = () => {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const refreshList = useRef<HTMLAnchorElement>(null);
  // Set at once on a click, so a second click before the next render doesn't start a second run
  const runningRef = useRef(false);
  const unmountedRef = useRef(false);

  useEffect(
    () => () => {
      unmountedRef.current = true;
    },
    []
  );

  const remove = async (): Promise<void> => {
    const ids = selectedGameIds();
    if (ids.length === 0) {
      setStatus({ kind: 'none-selected' });
      return;
    }

    const { removable, skipped } = sortGames(ids);
    if (removable.length === 0) {
      setStatus({ kind: 'none-removable', skipped });
      return;
    }

    const hashKey = getCookie('HashKey') ?? '';
    const gamerId = signedInGamerId() ?? '';
    const finished: Extract<Status, { kind: 'finished' }> = { kind: 'finished', removed: 0, failed: 0, skipped };
    setStatus({ kind: 'removing', done: 0, total: removable.length });
    // Held now, as Preact empties the ref on unmount: the unmounted check below is then what stops the reload
    const reloadList = refreshList.current;
    const list = document.querySelector(`#chkMultiEdit_${removable[0]}`)?.closest('table') ?? null;
    const answered: string[] = [];

    // One at a time, with a pause between each, so the site isn't sent a burst
    for (const [index, id] of removable.entries()) {
      if (index > 0) {
        await pause(randomPause());
      }
      if (unmountedRef.current) {
        return;
      }
      try {
        await removeGame(id, hashKey, gamerId);
        answered.push(id);
      } catch (error) {
        finished.failed++;
        logger.warn('remove-games', `game ${id} wasn't removed`, error);
      }
      setStatus({ kind: 'removing', done: index + 1, total: removable.length });
    }

    if (unmountedRef.current) {
      return;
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
      finished.removed = answered.length - notRemoved.length;
      finished.failed += notRemoved.length;
    }
    setStatus(finished);
  };

  return (
    <li class={styles.removeGames}>
      <div class="buttons">
        <a
          class="button"
          href="#"
          role="button"
          title="Remove from collection"
          aria-disabled={status.kind === 'removing'}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (!runningRef.current) {
              runningRef.current = true;
              void remove().finally(() => {
                runningRef.current = false;
              });
            }
          }}
          onKeyDown={clickOnEnterOrSpace}
        >
          <img src="/images/icons/cancel.png" alt="" width={16} height={16} />
          Remove from collection
        </a>
      </div>
      {/* Always in the page, empty while idle: a screen reader announces changes to a live region it already knows */}
      <div class={styles.removeGamesStatus} role="status">
        {statusText(status)}
      </div>
      <a
        ref={refreshList}
        hidden
        href="javascript:GameCollection.ClearSelectedMultiEdit();AJAXList.FilterList('oGameCollection',true)"
      />
    </li>
  );
};
