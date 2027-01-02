import { counted, oneLine } from '@ta-x-lib';
import { mount } from '@ta-x-page';
import { Warning } from '@ta-x-ui';
import { useLayoutEffect } from 'preact/hooks';

import { matchPages, rowAchievement, shownGuides } from './guide-matches';
import { hasContent, type GuideAchievement, type SharedTitles } from './guide-matching';
import styles from './styles';

import type { LinkedPage } from './guide-site-links';
import type { PickedGuides } from './picked-guides';

// The site's guide link in an achievement's row, as site-quirks.md describes it
const achievementRows = 'ul.ach-panels > li, .ach-panel';
const guideLinkIn = (info: Element): HTMLAnchorElement | undefined =>
  [...info.querySelectorAll<HTMLAnchorElement>(':scope > span > a')].find(
    ({ pathname, hash, search }) =>
      /^\/a\d+\//.test(pathname) && (['#oSolutions', '#oAddSolution'].includes(hash) || search === '?showguides=1')
  );

// The achievement's own page: its row's title links to it; the achievement page's panel is on it
const achievementPage = (title: Element): string | undefined => {
  const { pathname } = title instanceof HTMLAnchorElement ? title : window.location;
  return /^\/a\d+\//.test(pathname) ? pathname : undefined;
};

// The site's count in a guide link: 0 for "Add a guide"; undefined for any other text, left alone
const siteCount = (link: Element): number | undefined => {
  const text = oneLine(link);
  const count = text.match(/^(\d+) guides?$/)?.[1];

  if (text === 'Add a guide') {
    return 0;
  }
  return count === undefined ? undefined : Number(count);
};

const guides = (count: number): string => counted(count, 'guide');

// Adds an achievement's copied guides to its link's count; "Add a guide" becomes a count too, linked to the solutions
// the copied guides show in (with the title the site gives its own counts). What it returns puts the link back as it was
const addToLink = (link: HTMLAnchorElement, title: string, added: number): (() => void) => {
  const before = { text: link.textContent, href: link.getAttribute('href'), title: link.getAttribute('title') };
  const count = siteCount(link);

  if (count === undefined) {
    return () => undefined;
  }

  link.textContent = guides(count + added);
  if (count === 0 && before.href !== null) {
    // The site's own form of the link, as its counts are written (not made absolute, as setting .hash would)
    link.setAttribute('href', before.href.replace(/#oAddSolution$/, '#oSolutions'));
    link.title = `How to unlock the ${title} achievement`;
  }

  return () => {
    link.textContent = before.text;
    if (before.href !== null) {
      link.setAttribute('href', before.href);
    }
    if (before.title === null) {
      link.removeAttribute('title');
    } else {
      link.setAttribute('title', before.title);
    }
  };
};

// Where the site shows no guide link, one of our own as the site draws its counts. An achievement page's panel has the
// site's lock (its unlock date if won, "Locked" if played and not, or empty), and its count goes in it, after that as
// " - N guides"; a row of a game the viewer hasn't played has none, and its count goes first in the info, in a plain
// span. What it returns takes it away
const drawLink = (info: Element, page: string, title: string, added: number): (() => void) => {
  const link = (
    <a href={`${page}#oSolutions`} title={`How to unlock the ${title} achievement`}>
      {guides(added)}
    </a>
  );
  const lock = info.querySelector(':scope > span.lock');

  if (lock) {
    const date = lock.textContent.trim();
    return mount(
      <>
        {date ? ' - ' : ''}
        {link}
      </>,
      lock
    ).unmount;
  }
  return mount(<span>{link}</span>, info, info.firstChild).unmount;
};

// Where a site has guides with the achievement's title that nothing says are its (several, or one that may be another
// achievement's): a warning linking to the achievement's page, whose guide site tab asks which is its (on that page, the
// warning alone, pointing to the tab), put in `parent` before `before`. What it returns takes it away
const drawChooseMark = (
  parent: Node,
  before: Node | null,
  page: string,
  onItsPage: boolean,
  reasons: string[]
): (() => void) => {
  const reason = reasons.join('. ');
  const label = onItsPage
    ? `${reason}: choose this achievement's in its guide site tab`
    : `${reason}: choose this achievement's on its page`;
  return mount(
    <span class={styles.guideCountsChoose}>
      {onItsPage ? (
        <span role="img" title={label} aria-label={label}>
          <Warning />
        </span>
      ) : (
        <a href={page} title={label} aria-label={label}>
          <Warning />
        </a>
      )}
    </span>,
    parent,
    before
  ).unmount;
};

// A site's linked pages, under its name
export type CountedSite = { name: string; pages: LinkedPage[] };

// What a row's achievement gets from the sites: every guide its page shows for it, and why any site's are left to choose
const countFor = (
  sites: CountedSite[],
  achievement: GuideAchievement,
  picks: PickedGuides,
  sharedTitles: SharedTitles
): { added: number; unsettled: string[] } => {
  let added = 0;
  const unsettled: string[] = [];

  sites.forEach(({ name, pages }) => {
    const matches = matchPages(pages, achievement, picks, sharedTitles);
    added += shownGuides(matches).length;

    matches.forEach(({ match }) => {
      if (match.kind === 'unsettled') {
        unsettled.push(`${name} has ${guides(match.candidates.length)} titled ${achievement.title}`);
      }
    });
  });

  return { added, unsettled };
};

// Puts a row's count and warning in place: the count added to the site's link, or one drawn where it has none, and the
// warning after the count (or first, where there's none). What it returns puts the row back
const countRow = (
  info: Element,
  page: string,
  onItsPage: boolean,
  title: string,
  added: number,
  unsettled: string[]
): (() => void)[] => {
  const link = guideLinkIn(info);
  const stops: (() => void)[] = [];

  if (added !== 0) {
    stops.push(link ? addToLink(link, title, added) : drawLink(info, page, title, added));
  }
  if (unsettled.length !== 0) {
    const count = link?.parentElement ?? (added !== 0 ? info.firstElementChild : null);
    stops.push(drawChooseMark(info, count ? count.nextSibling : info.firstChild, page, onItsPage, unsettled));
  }

  return stops;
};

// A controller of the site's guide links: each achievement's count includes the guides copied from the sites turned on,
// matched as its page matches them, and an achievement page's the guides imported from its other versions. Where a site's
// are left to choose, they add nothing until the user chooses, and a warning says so. Unmounting puts every link back
export const GuideCounts = ({
  sites,
  relatedGuides,
  picks,
  sharedTitles
}: {
  sites: CountedSite[];
  // The guides on show from the achievement's other versions, all the page's own achievement's (none on a list)
  relatedGuides: number;
  picks: PickedGuides;
  sharedTitles: SharedTitles;
}) => {
  useLayoutEffect(() => {
    // Most games have no copied guides: no row is read before the page shows
    if (relatedGuides === 0 && !sites.some(({ pages }) => pages.some(({ guides }) => guides?.some(hasContent)))) {
      return undefined;
    }

    const stops = [...document.querySelectorAll(achievementRows)].flatMap((row) => {
      const info = row.querySelector(':scope > .info');
      const titleElement = row.querySelector(':scope > .title');
      const achievement = rowAchievement(row);

      if (!info || !titleElement || !achievement) {
        return [];
      }

      const page = achievementPage(titleElement) ?? `/a${achievement.id}/`;
      const { added, unsettled } = countFor(sites, achievement, picks, sharedTitles);
      // The achievement page's panel's title is no link: the page is its own
      const onItsPage = !(titleElement instanceof HTMLAnchorElement);
      const copied = added + (onItsPage ? relatedGuides : 0);
      return countRow(info, page, onItsPage, achievement.title, copied, unsettled);
    });

    return () => stops.forEach((stop) => stop());
  }, [sites, relatedGuides, picks, sharedTitles]);

  return null;
};
