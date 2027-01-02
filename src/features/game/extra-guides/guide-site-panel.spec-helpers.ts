import { find, readFixtureDocument, submitAsk } from '@ta-x-test';

import { guideSitesStyles } from '../shared';
import { guideLinkSelectors } from '../shared/guide-sites/guide-links.spec-helpers';

import * as sharedTitles from './shared-titles';
import styles from './styles';

import type { SharedTitles } from './guide-matching';

// The game's achievements sharing a title, answered without its achievements page (none, unless given)
export const stubSharedTitles = (titles: SharedTitles = []) =>
  vi.spyOn(sharedTitles, 'loadSharedTitles').mockResolvedValue(titles);

// The achievements lists' fixtures keep only the lists, so a captured side column, which the section goes in, is put
// beside one. Nothing is added to a page with its own
export const addSideColumn = (): void => {
  if (!document.querySelector('.main aside')) {
    document.body.append(
      find('.main', readFixtureDocument('@ta-x-test-views/game-achievements/thor-side-column.html'))
    );
  }
};

// A guide site's tab panel in the Extra Guides section, by the site's id ('xbox-achievements'): its id is
// ta-x-tabs-<the tab group's id>-<the site's id>
export const guideSiteTabPanel = (siteId: string): string => `[id^="ta-x-tabs-"][id$="-${siteId}"]`;

// For the guide-site specs (achievement and achievements pages): what they read in one guide site's panel of the Extra
// Guides section, the site given by its id
export const guideSitePanel = (siteId: string) => {
  const tabPanel = guideSiteTabPanel(siteId);
  // The site's tab panel. Null where a test checks it isn't there
  const panel = (): HTMLElement | null => document.querySelector<HTMLElement>(tabPanel);
  // Its list of guide pages, and the form that adds one
  const links = (): HTMLElement => find(`.${guideSitesStyles.guideLinks}`, panel());

  return {
    panel,
    // The guide pages it lists
    rows: (): Element[] => [...find(tabPanel).querySelectorAll(guideLinkSelectors.row)],
    // The field asking for a guide page, null while it isn't asking
    field: (): HTMLInputElement | null =>
      find(tabPanel).querySelector<HTMLInputElement>(`.${guideSitesStyles.guideLinks} input[type="text"]`),
    // The ask form's button (Save, Add or Change)
    button: (): HTMLInputElement => find<HTMLInputElement>('input[type="submit"]', links()),
    // Types a guide page's address in and saves it
    submit: (url: string): MouseEvent => submitAsk(links(), url),
    // Every imported guide shown among the achievement's solutions, from any site
    solutions: (): Element[] => [...document.querySelectorAll(`.${styles.achievementGuideSolution}`)]
  };
};
