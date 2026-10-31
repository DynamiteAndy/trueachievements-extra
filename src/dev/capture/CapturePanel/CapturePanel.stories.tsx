import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { CapturePanel } from './CapturePanel';

// Capture mode's panel (dev builds only), as on the page: in its bottom right corner, styled inline. Its capture here
// only says what it was given
const meta = {
  title: 'Dev/CapturePanel',
  component: CapturePanel,
  args: { onCapture: async (fields) => `would capture ${JSON.stringify(fields)}` }
} satisfies Meta<typeof CapturePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

// Closed: the one button
export const Closed: Story = {};

// Open: the fields, the capture and close buttons, and what the last capture did once there is one
export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Capture page' }));
  }
};
