import { oneLine, toInt } from '@ta-x-lib';
import { waitForElement, whenParsed } from '@ta-x-page';
import { AchievementsRegex } from '@ta-x-site';

import { hasContent, matchGuide, type GuideAchievement, type GuideMatch, type SharedTitles } from './guide-matching';
import { picksFor, type PickedGuides } from './picked-guides';

import type { LinkedPage } from './guide-site-links';
import type { ImportedGuide } from './imported-guide';

// The guide for the achievement, and the linked guide page it came from
export type ShownGuide = { url: string; guide: ImportedGuide };

// On an achievement page, the achievement (what imported guides are matched to); null on other pages. Read also when
// the site hides the achievement from the viewer (`data-secret`, its title under a "SECRET" overlay), so its guide still
// shows
export const getAchievement = async (): Promise<GuideAchievement | null> => {
  if (!AchievementsRegex.Test.achievementUrl()) {
    return null;
  }

  // Read once the page is parsed: the script starts before it is, and finds the title's element before its text. Its
  // text as written (oneLine), not as shown (innerText): the site hides the title while the page loads, and a secret
  // achievement's after that
  const title = await waitForElement<HTMLSpanElement>('.ach-panel .title');
  await whenParsed();

  const panel = title?.closest('.ach-panel');
  return (panel && rowAchievement(panel)) ?? null;
};

// An achievement's row on the achievements and DLC pages, or the achievement page's panel, as guides are matched to it:
// its id from its title's link (a row) or its own (the panel, ap34853), and its description after its title, whose
// data-bf the site shows its gamerscore from ("50 - ")
export const rowAchievement = (row: Element): GuideAchievement | undefined => {
  const title = row.querySelector(':scope > .title');
  const id =
    title instanceof HTMLAnchorElement ? /^\/a(\d+)\//.exec(title.pathname)?.[1] : /^ap(\d+)$/.exec(row.id)?.[1];
  const text = oneLine(title);
  const description = row.querySelector(':scope > p');
  const gamerscore = toInt(description?.getAttribute('data-bf')) ?? undefined;

  return id && text ? { id, title: text, description: oneLine(description), gamerscore } : undefined;
};

// What a linked page has for the achievement
export type PageMatch = { url: string; match: GuideMatch };

// What each linked page has for the achievement, with the user's picks and the game's shared titles
export const matchPages = (
  pages: LinkedPage[],
  achievement: GuideAchievement,
  picks: PickedGuides,
  sharedTitles: SharedTitles
): PageMatch[] =>
  pages.map(({ url, guides }) => ({
    url,
    match: matchGuide(guides, achievement, picksFor(picks, url, achievement.title), sharedTitles)
  }));

// The guides to show for the achievement, in the links' order, each page's with those linking the same achievement
// after it: a site can link several guides to it (PSNProfiles, each on its own page; Gamertag Nation, each member's on
// one page), which show one at a time
export const shownGuides = (matches: PageMatch[]): ShownGuide[] =>
  matches.flatMap(({ url, match }) =>
    match.kind === 'found'
      ? [match.guide, ...(match.also ?? [])].filter(hasContent).map((guide) => ({ url, guide }))
      : []
  );
