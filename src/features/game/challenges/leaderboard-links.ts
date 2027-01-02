import { effectiveSettings, settingsFrom, whileSetting } from '@ta-x-storage';

import { addAchievementLeaderboardLink } from '../shared';

const effective = effectiveSettings.challenges.leaderboardLinks;

// While the effective setting is on (the challenges page's own with its override on, else the achievements page's),
// live: turned off, the links go. Returns the stop
export const leaderboardLinks = (): (() => void) =>
  whileSetting(settingsFrom(effective), () => effective.value, addAchievementLeaderboardLink);
