import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { EditWalkthroughSettings } from './EditWalkthroughSettings';

const { improvedImageSelector, autoSaveNotification } = settings.staff.walkthrough.editWalkthroughPage;

const fromArgs = settingArgs({ improvedImageSelector, autoSaveNotification });

interface Args {
  expanded: boolean;
  improvedImageSelector: boolean;
  autoSaveNotification: boolean;
}

// In the settings menu's Staff tab, with the group opened, and its settings set from their controls and put back after the story
const meta = {
  title: 'Staff/Walkthrough/Edit Walkthrough Page/EditWalkthroughSettings',
  component: EditWalkthroughSettings,
  args: { expanded: true, improvedImageSelector: false, autoSaveNotification: false },
  decorators: [settingsTab('staff'), expandedArg, fromArgs.decorator],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
