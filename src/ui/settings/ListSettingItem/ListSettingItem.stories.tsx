import { settings } from '@ta-x-storage';
import { settingsTab, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ForumSettings } from '../../../features/forum/ForumSettings';

// A keyword in the forums' thread filter list (ListSetting), in the settings menu's Forums tab (ForumSettings)
const meta = {
  title: 'UI/Settings/ListSettingItem',
  decorators: [settingsTab('forums')],
  render: () => <ForumSettings />,
  beforeEach: withSettings(
    [settings.forum.threadFilter, true],
    [settings.forum.threadFilterKeywords, ['giveaway']],
    [settings.forum.myThreads.overrideForumThreadFilter, false]
  )
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Value: Story = {};

// The click removes it from the list setting, the focus going back to the field
export const RemoveClicked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove giveaway' }));
  }
};
