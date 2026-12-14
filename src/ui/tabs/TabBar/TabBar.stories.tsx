import { version } from '@ta-x-project-root/package.json';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsMenuOpen } from '../../../features/all-pages/settings-menu';
import { SettingsMenu } from '../../../features/all-pages/settings-menu/SettingsMenu';
import { settingsTabs } from '../../../features/settings-tabs';

// The settings menu's tab bar, in the menu, open, with the real tabs the userscript hands it
const meta = {
  title: 'UI/Tabs/TabBar',
  render: () => <SettingsMenu version={version} settingsTabs={settingsTabs} />,
  beforeEach: () => {
    settingsMenuOpen.value = true;

    return () => (settingsMenuOpen.value = false);
  }
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The first tab, selected as it opens
export const FirstSelected: Story = {};

export const OtherSelected: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Games' }));
  }
};

// A view with no tab of its own shown (the version link's changelog): no tab is selected, and the first is the bar's
// tab stop
export const ViewWithoutTab: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Version/ }));
  }
};

// The arrow keys move along the bar, round from the first to the last
export const ArrowKeys: Story = {
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole('tab', { name: 'General' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
  }
};
