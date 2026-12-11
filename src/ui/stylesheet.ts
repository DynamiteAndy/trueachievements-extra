import { bodyReady } from '@ta-x-page';
import styles from '@ta-x-scss/index.scss';

import { rootClass } from './constants';

// The sheet goes in at once, so nothing shows unstyled; our root class goes on <body> once there is one. Returns the
// sheet's element, for Storybook to take away when it adds the sheet again
export const stylesheet = async (): Promise<HTMLStyleElement> => {
  const sheet = GM_addStyle(styles);
  (await bodyReady()).classList.add(rootClass);

  return sheet;
};
