import { Trophy } from '@ta-x-ui';

import { replacePlaceholderIcon } from './placeholder-icon';

// Draws our trophy in the site's Add Achievement button, in the colour of the toolbar's other icons. The site's is a dark
// grey picture, which barely shows on our dark toolbar
export const addAchievementIcon = (): Promise<void> =>
  replacePlaceholderIcon('.mce-btn[aria-label="Add Achievement"] .mce-ico', <Trophy />);
