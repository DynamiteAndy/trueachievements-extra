import { classNames } from '@ta-x-lib';
import { Wrench } from '@ta-x-ui';

import { HeaderPanelButton } from '../../shared/header-panel';
import { settingsMenuOpen } from '../settings-menu-open';
import styles from '../styles';

// The wrench in the site's header that opens and closes the settings menu
export const SettingsMenuButton = () => (
  <HeaderPanelButton open={settingsMenuOpen} label="Settings" class={classNames(styles.jsWrench, styles.wrench)}>
    <Wrench />
  </HeaderPanelButton>
);
