import { durationMs, logger } from '@ta-x-lib';

import { closeImportTab, giveUpImportAfter } from './handed-over-pages';

import type { SiteLink } from './GuideLinks';

// How long an import runs before its row says where to look: by then the site's tab is likely waiting on the user (a
// bot check) or never got the page
export const slowImportAfter = durationMs({ value: 30, period: 'seconds' });

// On a guide or sister site: closes a tab an import opened that never hands its page over (a bot check nobody answers),
// once its import has given up, as the page that would close it may have been left
export const giveUpImportTab = (): void => closeImportTab(giveUpImportAfter);

// Each site's imports take turns (a feature's own: its guides, or its reviews), so one tab is open at a time and the
// list's one message is about the import running; the others wait. Kept outside the panels, whose renders each make
// their own linkImports. Each import waiting its turn has a ticket of its own in `waiting`, dropped when its link is
// removed or its site's panel goes (the site turned off): its turn then does nothing, and a later import of the same
// page, with its own ticket, isn't taken for it
type Ticket = { queue: string; url: string };
const turns = new Map<string, Promise<void>>();
const waiting = new Set<Ticket>();

const dropWaiting = (matches: (ticket: Ticket) => boolean): void =>
  [...waiting].filter(matches).forEach((ticket) => waiting.delete(ticket));

// None of a queue's pages waiting their turn is imported, once its site's panel has gone (the site turned off): the
// import running finishes, and closes its tab
export const cancelWaitingImports = (queue: string): void => dropWaiting((ticket) => ticket.queue === queue);

const inTurn = (queue: string, run: () => Promise<void>): Promise<void> => {
  const turn = (turns.get(queue) ?? Promise.resolve()).then(run);
  turns.set(
    queue,
    turn.catch(() => undefined)
  );

  return turn;
};

// Forgets every turn, as a new page would (specs, between tests: an import left waiting on a tab would hold up the next
// test's)
export const forgetImportTurns = (): void => {
  turns.clear();
  waiting.clear();
};

interface LinkImportsOptions<Read, Link extends SiteLink> {
  // Whose imports take turns with this one's: the feature and site, e.g. guides:psnprofiles
  queue: string;
  // What was read from a page and stored, or null for nothing yet; rejects on an IndexedDB error
  read: (url: string) => Promise<Read | null>;
  // Reads the page in a tab the browser opens, resolving once it's handed over, or once `signal` gives up
  importFrom: (url: string, signal?: AbortSignal) => Promise<void>;
  // A row's changes once its page has been read, or wasn't (null)
  toChanges: (read: Read | null) => Partial<Link>;
  // Changes the row of the page at `url`
  update: (url: string, changes: Partial<Link>) => void;
  // For the warning when an import fails: the log's area, and what was being imported ("guides", "review")
  logArea: string;
  noun: string;
}

// The import of a site's linked page, shared by its guides and its review: importLink reads it in a tab, its row saying
// "Importing…" and where to look once it runs on, giving up after a while, and readLink uses what was read already,
// importing only otherwise. The row shows what was read, also when the import failed (an IndexedDB error), rather than
// "Importing…" for good, and says so when nothing was
export const linkImports = <Read, Link extends SiteLink>({
  queue,
  read,
  importFrom,
  toChanges,
  update,
  logArea,
  noun
}: LinkImportsOptions<Read, Link>) => {
  const runImport = async (url: string): Promise<void> => {
    update(url, { importing: true, waiting: false } as Partial<Link>);
    const slowTimer = setTimeout(() => update(url, { slow: true } as Partial<Link>), slowImportAfter);
    const giveUp = new AbortController();
    const giveUpTimer = setTimeout(() => giveUp.abort(), giveUpImportAfter);

    try {
      await importFrom(url, giveUp.signal);
    } catch (error) {
      logger.warn(logArea, `${url}'s ${noun} couldn't be imported`, error);
    } finally {
      clearTimeout(slowTimer);
      clearTimeout(giveUpTimer);
    }

    const stored = await read(url).catch(() => null);
    update(url, { importing: false, slow: false, failed: stored === null, ...toChanges(stored) });
  };

  // Its row says "Waiting…" while another page of the site imports
  const importLink = (url: string): Promise<void> => {
    const ticket: Ticket = { queue, url };
    update(url, { importing: true, waiting: true, slow: false, failed: false } as Partial<Link>);
    waiting.add(ticket);

    // At its turn, a page read while it waited (the user opened it, or another game's import did) needs no tab
    return inTurn(queue, async () => {
      if (!waiting.delete(ticket)) {
        return;
      }

      const stored = await read(url).catch(() => null);
      if (stored) {
        update(url, { importing: false, waiting: false, ...toChanges(stored) });
        return;
      }

      await runImport(url);
    });
  };

  // A removed link's page, if it's waiting its turn, isn't imported
  const cancel = (url: string): void => dropWaiting((ticket) => ticket.queue === queue && ticket.url === url);

  const readLink = async (url: string): Promise<void> => {
    const stored = await read(url).catch(() => null);

    if (stored) {
      update(url, toChanges(stored));
      return;
    }

    await importLink(url);
  };

  return { importLink, readLink, cancel };
};
