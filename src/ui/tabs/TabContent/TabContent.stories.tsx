import { version } from '@ta-x-project-root/package.json';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsMenuOpen } from '../../../features/all-pages/settings-menu';
import { SettingsMenu } from '../../../features/all-pages/settings-menu/SettingsMenu';
import { settingsTabs } from '../../../features/settings-tabs';

// The settings menu's panels, in the menu, open: each tab's panel is lazy, built the first time it shows
const meta = {
  title: 'UI/Tabs/TabContent',
  render: () => <SettingsMenu version={version} settingsTabs={settingsTabs} />,
  beforeEach: () => {
    settingsMenuOpen.value = true;

    return () => (settingsMenuOpen.value = false);
  }
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The General tab's panel shown; the other tabs' panels, never shown, have nothing built in them
export const Visible: Story = {};

// The Forums tab's panel, shown once and hidden again: it keeps what it built
export const ShownBeforeNowHidden: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Forums' }));
    await userEvent.click(canvas.getByRole('tab', { name: 'General' }));
  }
};

// A view no tab shows (the version link's changelog and credits): a named region rather than a tab's panel
export const Region: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Version/ }));
  }
};
