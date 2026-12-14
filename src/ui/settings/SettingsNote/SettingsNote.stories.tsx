import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import Guides from '../../../features/game/extra-guides/ExtraGuidesSettings/ExtraGuidesSettings.stories';

// The note shows at the top of a settings group, so its story is a group that has one: Extra Guides' (its render,
// decorators and controls). Extra Reviews' settings show the same, with their own text
const meta = {
  ...Guides,
  title: 'UI/Settings/SettingsNote'
} satisfies Meta<NonNullable<typeof Guides.args>>;

export default meta;

type Story = StoryObj<typeof meta>;

// Above Extra Guides' sites, shown with every site off as with any on
export const AboveASettingsGroup: Story = {};
