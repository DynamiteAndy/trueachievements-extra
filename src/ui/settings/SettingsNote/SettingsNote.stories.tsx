import { expandedArg, settingsTab, toggle } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ExtraGuidesSettings } from '../../../features/game/extra-guides/ExtraGuidesSettings';

// The note at the top of a settings group: Extra Guides', opened in the settings menu's Games tab. Extra Reviews'
// settings show the same, with their own text
const meta = {
  title: 'UI/Settings/SettingsNote',
  render: () => <ExtraGuidesSettings />,
  decorators: [settingsTab('games'), expandedArg],
  args: { expanded: true },
  argTypes: {
    expanded: toggle('State', 'Group opened')
  }
} satisfies Meta<{ expanded: boolean }>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AboveASettingsGroup: Story = {};
