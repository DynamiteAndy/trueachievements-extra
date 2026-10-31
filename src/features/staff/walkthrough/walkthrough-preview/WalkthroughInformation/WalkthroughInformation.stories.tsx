import { markStaffPage } from '@ta-x-storybook';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { WalkthroughInformation } from './WalkthroughInformation';

type Props = ComponentProps<typeof WalkthroughInformation>;

// Alone in the preview's side column while the walkthrough is found or asked for, as WalkthroughPreviewAside shows it
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughInformation',
  component: WalkthroughInformation,
  beforeEach: markStaffPage,
  render: (props: Props) => (
    <div class="main middle">
      <main />
      <aside>
        <WalkthroughInformation {...props} />
      </aside>
    </div>
  ),
  args: { onSave: fn(async (): Promise<void> => undefined) }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Asking for the walkthrough. Controls: `status` loading shows the loader; `notFound` asks again after an id typed in
// wasn't found
export const Asking: Story = {
  args: { status: 'ask', notFound: false },
  argTypes: { status: { control: 'inline-radio', options: ['loading', 'ask'] } }
};

// An id typed in and saved: the loader shows while it's looked up, which here never ends
export const LookingUp: Story = {
  args: { status: 'ask', onSave: fn(() => new Promise<void>(() => undefined)) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Walkthrough Id' }), '4138');
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  }
};
