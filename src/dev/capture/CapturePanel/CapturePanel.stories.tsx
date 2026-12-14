import { noControl, toggle } from '@ta-x-storybook';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { CapturePanel } from './CapturePanel';

// Open: the fields, the capture and close buttons, the record section, and what the last capture or recording did.
// Closed: the one button
type Args = ComponentProps<typeof CapturePanel> & { open: boolean };

const Panel = ({ open, ...props }: Args) => {
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (open) {
      panel.current?.querySelector('button')?.click();
    }
  }, [open]);

  return (
    <div ref={panel}>
      <CapturePanel {...props} />
    </div>
  );
};

// Capture mode's panel (dev builds only), as on the page: in its bottom right corner, styled inline. Its capture and
// recording here only say what they were given
const meta = {
  title: 'Dev/CapturePanel',
  render: (args) => <Panel {...args} />,
  args: {
    open: true,
    onCapture: async (fields) => `would capture ${JSON.stringify(fields)}`,
    onRecord: async (match) => `would record answers to addresses containing "${match}"`,
    onSaveRecording: async (name) => `would save ${name}.json`
  },
  argTypes: {
    open: toggle('State', 'Panel open'),
    onCapture: noControl,
    onRecord: noControl,
    onSaveRecording: noControl
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAPage: Story = {};
