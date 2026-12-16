import type { ComponentChildren } from 'preact';

import styles from '../styles';

// A note at the top of a group of settings, for what its settings have in common (shown under each it would repeat),
// in their helper text's size
export const SettingsNote = ({ children }: { children: ComponentChildren }) => (
  <div class={styles.settingsNote}>
    <p class={styles.checkboxHelperText}>{children}</p>
  </div>
);
