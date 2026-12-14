import { logger } from '@ta-x-lib';
import { applyLive, settings } from '@ta-x-storage';
import { createElement, createPortal } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useState } from 'preact/hooks';

import { walkthroughMarkup } from '../../shared';
import {
  type AchievementLinks,
  linkAchievements,
  linkNames,
  type ReadGamePage,
  type RowAchievementIds,
  type TableLink
} from '../clickable-table-links';
import { ManageWalkthroughAchievementRow, NameWithVersions, nameWithVersion } from '../ManageWalkthroughAchievementRow';

const { manageWalkthrough } = settings.staff.walkthrough;

// A table cell showing a link in place of its name: the link as its own page has it (its attributes, with `href`), and
// any other versions' links after it, while the cell's own content waits aside until unmount
const LinkedCell = ({ cell, link, href, label, others }: TableLink) => {
  // Read while rendering, before the link is added to the cell
  const siteContent = useMemo(() => [...cell.childNodes], [cell]);

  useLayoutEffect(() => {
    siteContent.forEach((node) => node.remove());
    return () => cell.prepend(...siteContent);
  }, [cell, siteContent]);

  const attributes = Object.fromEntries([...link.attributes].map(({ name, value }) => [name, value]));

  return createPortal(
    <NameWithVersions others={others}>
      {createElement('a', { ...attributes, href }, nameWithVersion(link.textContent, label))}
    </NameWithVersions>,
    cell
  );
};

interface ManageWalkthroughTableLinksProps {
  // The site's panels, once each has turned up (the achievements once merged)
  achievements: HTMLElement | null;
  // Which achievement each of its rows is, where its name can't say
  achievementIds?: RowAchievementIds;
  games: HTMLElement | null;
  gamers: HTMLElement | null;
  // The selected walkthrough's preview, as the controller reads it
  readPreview: () => Promise<Document | null>;
  // Its games' achievements pages, as the controller reads them
  readGamePage: ReadGamePage;
}

// Links the names in the manage page's achievements, games and gamers tables to what the selected walkthrough's preview
// links them to, and adds the games' achievements the walkthrough doesn't list yet (counted in the list's total).
// Everything goes back as it was on unmount
const TableLinks = ({
  achievements,
  achievementIds,
  games,
  gamers,
  readPreview,
  readGamePage
}: ManageWalkthroughTableLinksProps) => {
  const [preview, setPreview] = useState<Document | null>(null);
  const [achievementLinks, setAchievementLinks] = useState<AchievementLinks | undefined>(undefined);

  useEffect(() => {
    let unmounted = false;
    // Without the preview the tables stay as the site drew them
    readPreview()
      .then((found) => {
        if (!unmounted) {
          setPreview(found);
        }
      })
      .catch((error: unknown) => {
        logger.warn('manage-walkthrough', "the walkthrough's preview couldn't be read", error);
      });

    return () => {
      unmounted = true;
    };
  }, [readPreview]);

  // Matched while rendering, so each cell's name is read before its link replaces it
  const gameLinks = useMemo(
    () =>
      preview && games
        ? linkNames(games, `${walkthroughMarkup.gamesTable} .c1`, [
            ...preview.querySelectorAll<HTMLAnchorElement>(walkthroughMarkup.previewGameLinks)
          ])
        : [],
    [preview, games]
  );
  const gamerLinks = useMemo(
    () =>
      preview && gamers
        ? linkNames(gamers, `${walkthroughMarkup.gamersTable} .c1`, [
            ...preview.querySelectorAll<HTMLAnchorElement>(walkthroughMarkup.previewEditorLinks)
          ])
        : [],
    [preview, gamers]
  );

  useEffect(() => {
    if (!preview || !achievements) {
      return undefined;
    }

    let unmounted = false;
    void linkAchievements(achievements, preview, achievementIds, readGamePage).then((found) => {
      if (!unmounted) {
        setAchievementLinks(found);
      }
    });

    return () => {
      unmounted = true;
    };
  }, [preview, achievements, achievementIds, readGamePage]);

  const missingRows = achievementLinks?.missing.map(({ name, href, label, others }) => (
    <ManageWalkthroughAchievementRow key={href} name={name} href={href} label={label} others={others} />
  ));
  const total = achievementLinks ? achievements?.querySelector(walkthroughMarkup.achievementsTotal) : null;

  return (
    <>
      {gameLinks.map((tableLink, index) => (
        <LinkedCell key={`game-${index}`} {...tableLink} />
      ))}
      {gamerLinks.map((tableLink, index) => (
        <LinkedCell key={`gamer-${index}`} {...tableLink} />
      ))}
      {achievementLinks?.links.map((tableLink, index) => (
        <LinkedCell key={`achievement-${index}`} {...tableLink} />
      ))}
      {achievementLinks &&
        achievementLinks.missing.length > 0 &&
        (achievementLinks.body
          ? createPortal(<>{missingRows}</>, achievementLinks.body)
          : createPortal(<tbody>{missingRows}</tbody>, achievementLinks.table))}
      {achievementLinks && total && createPortal(`/${achievementLinks.rows}`, total)}
    </>
  );
};

// Part of the manage walkthrough page's controller: the table links while their setting is on. It applies live (read
// with .value): turned off, the links unmount and give the tables back; turned on again, they're read afresh
export const ManageWalkthroughTableLinks = (props: ManageWalkthroughTableLinksProps) => {
  const on = manageWalkthrough.clickableTableLinks.value;

  // While mounted, changing it needs no reload, so the settings menu's notice leaves it out. A layout effect, so
  // unmounting unregisters it at once
  useLayoutEffect(() => applyLive(manageWalkthrough.clickableTableLinks), []);

  return on ? <TableLinks {...props} /> : null;
};
