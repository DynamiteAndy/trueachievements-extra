import { callAll, timed } from '@ta-x-lib';
import { addClasses, moveInto } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { useLayoutEffect, useMemo, useState } from 'preact/hooks';

import { nameKey, useElement, walkthroughMarkup } from '../../shared';
import {
  achievementRows,
  gamePageReader,
  readTableAchievementIds,
  type RowAchievementIds,
  selectedWalkthroughPreview
} from '../clickable-table-links';
import { ManageWalkthroughTableLinks } from '../ManageWalkthroughTableLinks';
import styles from '../styles';

const { manageWalkthrough } = settings.staff.walkthrough;

// An achievement guided on several pages is listed once per page: merges each into its first row, listing every page,
// and corrects the list's total. Rows are the same achievement by name, or by id for a name two achievements share
// (readTableAchievementIds); such a row whose id couldn't be read is left as it is. Returns how to undo it
const deDupeAchievements = (
  achievementsPanel: HTMLElement,
  { ids, names: byIdNames }: RowAchievementIds
): (() => void) => {
  const names = achievementRows(achievementsPanel).flatMap((row) => row.querySelector<HTMLElement>('.c1') ?? []);
  const byAchievement = new Map<string, HTMLElement[]>();
  for (const name of names) {
    const key = nameKey(name.textContent);
    const row = name.closest('tr');
    const id = row ? ids.get(row) : undefined;
    if (byIdNames.has(key) && !id) {
      continue;
    }
    const achievement = id ? `#${id}` : key;
    byAchievement.set(achievement, [...(byAchievement.get(achievement) ?? []), name]);
  }
  const duplicates = [...byAchievement.values()].filter((rows) => rows.length > 1);
  const undo: (() => void)[] = [];

  if (duplicates.length === 0) {
    return () => undefined;
  }

  let removedRows = 0;

  for (const rows of duplicates) {
    // Each name's pages are the cell after it
    const firstPages = rows[0].nextElementSibling;
    if (!(firstPages instanceof HTMLElement)) {
      continue;
    }
    const firstPagesText = firstPages.textContent;

    for (const name of rows.slice(1)) {
      const row = name.closest('tr');
      const parent = row?.parentNode;
      const pages = name.nextElementSibling;
      if (!row || !parent || !(pages instanceof HTMLElement)) {
        continue;
      }

      const next = row.nextSibling;
      firstPages.textContent += `, ${pages.textContent.trim()}`;
      row.remove();
      removedRows++;
      undo.push(() => parent.insertBefore(row, next));
    }

    undo.push(() => {
      firstPages.textContent = firstPagesText;
    });
  }

  const total = achievementsPanel.querySelector<HTMLElement>(walkthroughMarkup.achievementsTotal);
  if (total) {
    const totalText = total.textContent;
    total.textContent = totalText.replace(names.length.toString(), (names.length - removedRows).toString());
    undo.push(() => {
      total.textContent = totalText;
    });
  }

  return () => callAll(undo, { reverse: true });
};

interface ManageWalkthroughProps {
  // The site's walkthrough holder (#divWalkthroughHolder); the controller is mounted after its walkthrough details
  holder: HTMLElement;
}

// A controller for the staff manage walkthrough page: it renders a right sidebar container after the walkthrough's
// details and moves the site's achievements, games, gamers and other site panels into it (a missing one is skipped),
// merging achievements listed on several pages, and links their tables' names (ManageWalkthroughTableLinks). It also
// moves the hidden Action menu's items into the buttons row. Everything it moves or changes goes back as it was on
// unmount
export const ManageWalkthrough = ({ holder }: ManageWalkthroughProps) => {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const achievements = useElement(walkthroughMarkup.achievementsPanel, holder);
  const games = useElement(walkthroughMarkup.gamesPanel, holder);
  const gamers = useElement(walkthroughMarkup.gamersPanel, holder);
  const otherSiteLink = useElement('#chWalkthroughOtherSiteLink', holder);
  const actionMenu = useElement('#btnWalkthrough_Options', holder);
  // The list's total follows its table, so once it's there the whole list has been parsed: the merge waits for it and
  // runs once, on every row
  const total = useElement(walkthroughMarkup.achievementsTotal, achievements);
  const [merged, setMerged] = useState<{ panel: HTMLElement; ids: RowAchievementIds; linksOn: boolean } | null>(null);
  // The selected walkthrough's preview, read once for the merge and the table links, whichever asks first
  const readPreview = useMemo(() => {
    let preview: Promise<Document | null> | undefined;
    return () => (preview ??= selectedWalkthroughPreview());
  }, []);
  // Its games' achievements pages, likewise read once for both
  const readGamePage = useMemo(() => gamePageReader(), []);
  // The table links need the ids of a shared name's rows even where it's listed once; turned on live, the ids are read
  // again for them
  const linksOn = manageWalkthrough.clickableTableLinks.value;

  useLayoutEffect(() => {
    const panel = total ? achievements : null;
    if (!panel) {
      return undefined;
    }

    // Merged by name at once, so the unmerged rows are never painted; a name two achievements of one game share is
    // merged again by its rows' ids once they're read, the only case that waits on them. The read takes the rows as the
    // site lists them before it awaits anything, so it's started before the merge removes any
    let unmounted = false;
    const read = readTableAchievementIds(panel, readPreview, readGamePage, linksOn);
    let undo = timed('Manage walkthrough: merge duplicates', () =>
      deDupeAchievements(panel, { ids: new Map(), names: new Set() })
    );
    void read.then((ids) => {
      if (unmounted) {
        return;
      }
      if (ids.names.size > 0) {
        undo();
        undo = timed('Manage walkthrough: merge duplicates by id', () => deDupeAchievements(panel, ids));
      }
      setMerged({ panel, ids, linksOn });
    });

    return () => {
      unmounted = true;
      undo();
      // Its rows are gone with the undo, so the links wait for the next merge rather than an earlier one's ids
      setMerged(null);
    };
  }, [total, achievements, readPreview, readGamePage, linksOn]);

  // The panels that have turned up so far, in their order
  useLayoutEffect(() => {
    if (!container) {
      return undefined;
    }

    return moveInto(
      container,
      [achievements, games, gamers, otherSiteLink].filter((panel) => panel !== null)
    );
  }, [container, achievements, games, gamers, otherSiteLink]);

  // The Action menu's items (Add page, View public page, Preview, View and edit content, Clear Cache), shown as
  // buttons in the row the menu sits in. The row is spaced as a wrapping flex row: the site's own buttons are spaced
  // by the whitespace between them, which the moved items don't have, and a wrapped second row would have no gap
  useLayoutEffect(() => {
    const items = actionMenu ? [...actionMenu.querySelectorAll<HTMLAnchorElement>('li a')] : [];
    const buttonsRow = items[0]?.closest('.buttons');

    if (!buttonsRow) {
      return undefined;
    }

    // The site's own `button` class, where an item has it, stays on (addClasses)
    const giveClassesBack = [
      ...items.map((item) => addClasses(item, 'button')),
      addClasses(buttonsRow, styles.manageWalkthroughActionButtonsRow)
    ];
    const putBack = moveInto(buttonsRow, items);

    return () => {
      putBack();
      callAll(giveClassesBack);
    };
  }, [actionMenu]);

  return (
    <>
      <div ref={setContainer} class={styles.manageWalkthroughContainer} />
      {/* The links count and portal into the merged list's rows and total, so they read it once it's merged; turned on
          live, they wait for the merge redone with the ids read for them, and are gone before it's undone */}
      <ManageWalkthroughTableLinks
        achievements={merged?.linksOn === linksOn ? merged.panel : null}
        achievementIds={merged?.ids}
        games={games}
        gamers={gamers}
        readPreview={readPreview}
        readGamePage={readGamePage}
      />
    </>
  );
};
