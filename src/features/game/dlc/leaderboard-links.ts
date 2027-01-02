import { effectiveSettings, whileSetting } from '@ta-x-storage';

import { addAchievementLeaderboardLink } from '../shared';

const effective = effectiveSettings.dlc.leaderboardLinks;

// While the effective setting is on (the DLC page's own with its override on, else the achievements page's), live; the
// override itself is registered by override-applied-live.ts, so only the two settings it picks between are here.
// Turned off, the links go. Returns the stop
export const leaderboardLinks = (): (() => void) =>
  whileSetting([effective.from.own, effective.from.parent], () => effective.value, addAchievementLeaderboardLink);
