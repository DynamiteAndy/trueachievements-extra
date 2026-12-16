import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { CapturePanel } from './CapturePanel';

// Capture mode's panel (dev builds only), as on the page: in its bottom right corner, styled inline. Its capture and
// recording here only say what they were given
const meta = {
  title: 'Dev/CapturePanel',
  component: CapturePanel,
  args: {
    onCapture: async (fields) => `would capture ${JSON.stringify(fields)}`,
    onRecord: async (match) => `would record answers to addresses containing "${match}"`,
    onSaveRecording: async (name) => `would save ${name}.json`
  }
} satisfies Meta<typeof CapturePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

// Closed: the one button
export const Closed: Story = {};

// Open: the fields, the capture and close buttons, the record section, and what the last capture or recording did
export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Capture page' }));
  }
};
