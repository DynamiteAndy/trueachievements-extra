import { expandedArg, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { MyThreadsSettings } from '../../../features/forum/my-threads/MyThreadsSettings';

// My Threads' group in the settings menu's Forums tab (MyThreadsSettings), its first row the override. The `expanded`
// control opens or closes the group by its header, as a click would (expandedArg)
const meta = {
  title: 'UI/Accordion/Accordion',
  decorators: [settingsTab('forums'), expandedArg],
  render: () => <MyThreadsSettings />
} satisfies Meta;

export default meta;

export const Closed: StoryObj<{ expanded: boolean }> = {
  args: { expanded: false }
};
