import { version } from '@ta-x-project-root/package.json';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsMenuOpen } from '../../../features/all-pages/settings-menu';
import { SettingsMenu } from '../../../features/all-pages/settings-menu/SettingsMenu';
import { settingsTabs } from '../../../features/settings-tabs';

// The settings menu's tabs, in the menu, open, with the real tabs the userscript hands it: the bar (TabBar), its tabs
// (TabLink, marked along their bottom) and their panels (TabContent), each built the first time it shows and kept once
// hidden. A click or the arrow keys select one, round from the last to the first; the footer's views have no tab, so
// none is selected. Tabs marked along their top are Extra Guides' (TabbedSection's story)
const meta = {
  title: 'UI/Tabs',
  render: () => <SettingsMenu version={version} settingsTabs={settingsTabs} />,
  beforeEach: () => {
    settingsMenuOpen.value = true;

    return () => (settingsMenuOpen.value = false);
  }
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSettingsMenu: Story = {};
