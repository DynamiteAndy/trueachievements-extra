import { settings } from '@ta-x-storage';

import type { Setting } from '@ta-x-storage';

import { AllPagesSettings } from './all-pages';
import startSettingsMenu, { type SettingsTab } from './all-pages/settings-menu';
import { ForumSettings } from './forum';
import { GameSettings, settingsAppliedOnArrival } from './game';
import { GamerSettings } from './gamer';
import { GamesListSettings } from './games-list';
import { NewsSettings } from './news';
import { ProductsSettings } from './products';
import { StaffWalkthroughSettings } from './staff/walkthrough';

// The Games tab: the games list's row, then a game's pages
const GamesSettings = () => (
  <>
    <GamesListSettings />
    <GameSettings />
  </>
);

// The settings menu's tabs, in the menu's order, each showing one or more areas' settings. Handed to the menu here (with
// the settings that don't apply live, for its reload notice) rather than imported by it, as features import the menu (the
// sticky header, the giveaway opt-in)
export const settingsTabs: SettingsTab[] = [
  { id: 'general', label: 'General', Settings: AllPagesSettings },
  { id: 'forums', label: 'Forums', Settings: ForumSettings },
  { id: 'gamer', label: 'Gamer', Settings: GamerSettings },
  { id: 'games', label: 'Games', Settings: GamesSettings },
  { id: 'news', label: 'News', Settings: NewsSettings },
  { id: 'products', label: 'Products', Settings: ProductsSettings },
  { id: 'staff', label: 'Staff', Settings: StaffWalkthroughSettings }
];

const { manageWalkthrough } = settings.staff.walkthrough;

// The settings a change to needs a reload for: read once as the page loads, or (backgroundTab) used by fetches the page has
// already made. Every other one applies as it's changed, or on a fresh arrival. One that can't apply live must be listed
// here, or the menu says nothing when it changes
export const settingsAppliedOnReload: readonly Setting[] = [
  settings.allPages.fallbacks.backgroundTab,
  manageWalkthrough.defaultStatus,
  manageWalkthrough.defaultStatusValue,
  manageWalkthrough.autoSelectFirst
];

export const settingsMenu = (): Promise<void> =>
  startSettingsMenu(settingsTabs, { onReload: settingsAppliedOnReload, onArrival: settingsAppliedOnArrival });
