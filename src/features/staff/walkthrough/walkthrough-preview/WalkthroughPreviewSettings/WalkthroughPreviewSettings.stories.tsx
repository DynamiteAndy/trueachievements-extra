import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { WalkthroughPreviewSettings } from './WalkthroughPreviewSettings';

const fromArgs = settingArgs({
  populateAsideContent: settings.staff.walkthrough.walkthroughPreview.populateAsideContent
});

// In the settings menu's Staff tab; `expanded` opens or closes the group
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughPreviewSettings',
  decorators: [settingsTab('staff'), expandedArg, fromArgs.decorator],
  beforeEach: fromArgs.beforeEach,
  render: () => <WalkthroughPreviewSettings />,
  args: { populateAsideContent: false, expanded: true }
} satisfies Meta<Record<'populateAsideContent' | 'expanded', boolean>>;

export default meta;

type Story = StoryObj<typeof meta>;

// Its default, off. Control: `populateAsideContent`, which the panel's toggle follows; on, its helper text says which
// walkthroughs it fills the column for
export const Off: Story = {};
