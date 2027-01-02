import { settings, whileSetting } from '@ta-x-storage';

import { addAchievementLeaderboardLink } from '../shared';

const setting = settings.game.achievements.leaderboardLinks;

// While the setting is on, live: turned off, the links go. Returns the stop
export const leaderboardLinks = (): (() => void) =>
  whileSetting([setting], () => setting.value, addAchievementLeaderboardLink);
