import { version } from '@ta-x-project-root/package.json';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsTabs } from '../../../settings-tabs';
import { settingsMenuOpen } from '../settings-menu-open';

import { SettingsMenu } from './SettingsMenu';

// Open (the story's own arg): the menu's open state, which the wrench sets. Closed it renders hidden
type Args = ComponentProps<typeof SettingsMenu> & { open: boolean };

// Opens a tab by its button in the tab bar
const openTab =
  (name: string): Story['play'] =>
  async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name }));
  };

// Opens a view by its link in the footer
const openView =
  (name: RegExp): Story['play'] =>
  async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name }));
  };

// With the real tabs the userscript hands it, at the end of the page where it goes without the site's gamer panel, open
// or closed by its Open control
const meta = {
  title: 'All Pages/Settings Menu/SettingsMenu',
  component: SettingsMenu,
  render: ({ open, ...props }: Args) => {
    settingsMenuOpen.value = open;
    return <SettingsMenu {...props} />;
  },
  args: { version, settingsTabs, open: true },
  argTypes: { settingsTabs: { table: { disable: true } } },
  beforeEach: () => () => (settingsMenuOpen.value = false)
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// The first tab, selected as it opens
export const General: Story = {};

export const Forums: Story = { play: openTab('Forums') };

export const Gamer: Story = { play: openTab('Gamer') };

export const Games: Story = { play: openTab('Games') };

export const News: Story = { play: openTab('News') };

export const Staff: Story = { play: openTab('Staff') };

// The version link's view, in place of the tab
export const ChangelogAndCredits: Story = { play: openView(/^Version/) };

export const FeatureDocumentation: Story = { play: openView(/^Feature Documentation$/) };
