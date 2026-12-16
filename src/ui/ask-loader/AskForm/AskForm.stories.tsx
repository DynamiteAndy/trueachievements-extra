import threadPage from '@ta-x-test-views/forum-thread/digimon-survive-walkthrough.html?raw';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ShowOwnerProgress } from '../../../features/forum/view-thread/show-owner-progress/ShowOwnerProgress';

// Cancellable: opened on request (the section's pencil), which gives it a Cancel
type Props = ComponentProps<typeof ShowOwnerProgress> & { cancellable: boolean };

// The walkthrough link the thread's "has now been published" post gives
const walkthroughLink = [
  ...new DOMParser().parseFromString(threadPage, 'text/html').querySelectorAll<HTMLAnchorElement>('ul.posts a')
].map(({ href }) => href)[1];

// The ask form of the side column's Walkthrough Information section on a walkthrough's forum thread
// (ShowOwnerProgress), which its AskLoader shows while asking for the walkthrough's link
const meta = {
  title: 'UI/Ask Loader/AskForm',
  render: ({ cancellable, onCancel, ...props }: Props) => (
    <div class="main middle">
      <main />
      <aside>
        <ShowOwnerProgress {...props} onCancel={cancellable ? onCancel : undefined} />
      </aside>
    </div>
  ),
  args: { status: 'ask', cancellable: false, onSave: fn(async () => true), onChange: fn(), onCancel: fn() },
  argTypes: { status: { control: 'inline-radio', options: ['ask', 'loading'] } }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Asking, from the controls: cancellable is the form opened on request (the section's pencil), with no text above, a
// Cancel, and the field taking the focus (when the story loads with it on); loading is the form hidden by its
// AskLoader while it isn't asking, keeping what was typed
export const Asking: Story = {};

export const Typed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Walkthrough Url' }), walkthroughLink);
  }
};

// Saved and found: the field empties, for the next time it's opened
export const Saved: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Walkthrough Url' }), walkthroughLink);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  }
};

// Saved but not found: what was typed stays, to fix
export const NotFound: Story = {
  args: { onSave: fn(async () => false) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Walkthrough Url' }), `${walkthroughLink}{Enter}`);
  }
};

// Escape cancels a form opened on request, emptying it
export const Cancelled: Story = {
  args: { cancellable: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Walkthrough Url' }), `${walkthroughLink}{Escape}`);
  }
};
