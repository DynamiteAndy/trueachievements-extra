// The script's entry: on a guide site it reads the guides from the page; on TrueTrophies or TrueSteamAchievements it
// hands an achievement page's solutions over to an import of related guides; on TrueAchievements it starts everything at
// once (the maintenance task, the toast, the stylesheet, the settings menu and each feature group), and each waits for
// the part of the page it needs. Dev builds run src/dev first (Preact's debug warnings and DevTools, debug logging).
// Only one copy of the script runs on a page (claim-page.ts): a later one stands down.

import {
  settingsMenu,
  allPages,
  staffWalkthrough,
  forum,
  news,
  products,
  game,
  gamesList,
  gamer,
  readGuidePage,
  readReviewPage,
  isGuideSite,
  isOtherSisterSite,
  readRelatedPage,
  giveUpImportTab
} from '@ta-x-features';
import { handTabFetchBack, isTabFetch } from '@ta-x-fetch';
import { allConcurrently } from '@ta-x-lib';
import { followChangesOnReturn } from '@ta-x-storage';
import { stylesheet, toast } from '@ta-x-ui';

import { claimPage, isDevScript, warnDevStoodDown } from './claim-page';
import { forgetLastGamer, maintenance } from './maintenance';

if (!claimPage()) {
  // Another copy runs on this page
  if (isDevScript() && !isGuideSite() && !isOtherSisterSite()) {
    void warnDevStoodDown();
  }
} else if (isOtherSisterSite()) {
  // On TrueTrophies or TrueSteamAchievements (matched only for their achievement pages), just hand the page's solutions
  // over, where an import of related guides opened it, and see that import's tab closed
  void allConcurrently('Sister Site', [
    { name: 'sister-site:read-related-page', task: readRelatedPage },
    { name: 'sister-site:give-up-import-tab', task: giveUpImportTab }
  ]);
} else if (isGuideSite()) {
  // On a guide site (matched only for its guide and review pages), just read the guides or the review from the page the
  // user is on: each reader leaves the other's pages alone. A tab an import opened is closed after
  void allConcurrently('Guide Site', [
    { name: 'guide-site:read-guide-page', task: readGuidePage },
    { name: 'guide-site:read-review-page', task: readReviewPage },
    { name: 'guide-site:give-up-import-tab', task: giveUpImportTab }
  ]);
} else if (isTabFetch()) {
  // A background tab opened to load a page Cloudflare's check stopped a fetch of: just hand the page back, as the page
  // has it once parsed
  handTabFetchBack();
} else {
  // Nothing here waits for anything else: a failing task is logged and the rest carry on
  const start = (): void => {
    void allConcurrently<unknown>('Start-up', [
      { name: 'maintenance', task: maintenance },
      { name: 'settings-on-return', task: followChangesOnReturn },
      { name: 'component:toast', task: toast },
      { name: 'component:stylesheet', task: stylesheet },
      { name: 'feature:settings-menu', task: settingsMenu },
      { name: 'feature:all-pages', task: allPages },
      { name: 'feature:staff:walkthrough', task: staffWalkthrough },
      { name: 'feature:forum', task: forum },
      { name: 'feature:news', task: news },
      { name: 'feature:products', task: products },
      { name: 'feature:game', task: game },
      { name: 'feature:games-list', task: gamesList },
      { name: 'feature:gamer', task: gamer }
    ]);
  };

  // A different gamer signed in from the one the cache holds pages for: those go before anything reads one
  const forgetting = forgetLastGamer();
  if (forgetting) {
    void forgetting.finally(start);
  } else {
    start();
  }
}
