import { classNames } from '@ta-x-lib';

import type { ComponentChildren } from 'preact';

import { CheckboxSetting, type CheckboxSettingProps } from '../CheckboxSetting';
import styles from '../styles';

interface ToggleGroupProps extends CheckboxSettingProps {
  // The rows shown while the toggle is on, another group among them if one has rows of its own
  children: ComponentChildren;
}

// A settings menu toggle with the rows it shows while it's on, set out as one row (_settings.scss)
export const ToggleGroup = ({ children, ...toggle }: ToggleGroupProps) => (
  <div class={classNames('t-settings', styles.toggleGroup)}>
    <CheckboxSetting {...toggle} />

    {toggle.setting.value && children}
  </div>
);
