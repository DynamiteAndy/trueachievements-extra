import { memoizedFetches } from '@ta-x-fetch';
import { siteUrl } from '@ta-x-site';
import threadPage from '@ta-x-test-views/forum-thread/digimon-survive-walkthrough.html?raw';
import walkthroughPage from '@ta-x-test-views/game-walkthrough/digimon-survive.html?raw';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { getOwnerProgress } from '../../../features/forum/view-thread/show-owner-progress/find-owner-progress';
import {
  ShowOwnerProgress,
  type OwnerProgress
} from '../../../features/forum/view-thread/show-owner-progress/ShowOwnerProgress';

// Cancellable: asking again from the loaded section's pencil, which gives the form a Cancel
type Props = ComponentProps<typeof ShowOwnerProgress> & { cancellable: boolean };

// The thread's posts link the game, then the walkthrough once published
const [gameLink, walkthroughLink] = [
  ...new DOMParser().parseFromString(threadPage, 'text/html').querySelectorAll<HTMLAnchorElement>('ul.posts a')
].map(({ href }) => href);

// Digimon Survive's walkthrough read by the feature's own reader, as if fetched: its captured page given to the fetch
// cache under the story's own address (the reader reads only this site's pages), and taken out after
const readWalkthrough = async (): Promise<OwnerProgress | null> => {
  const url = new URL(new URL(walkthroughLink).pathname, window.location.href).href;
  await memoizedFetches.set(url, walkthroughPage);
  try {
    return await getOwnerProgress(url);
  } finally {
    await memoizedFetches.delete(url);
  }
};

// A lookup that never settles: the walkthrough typed in still being looked up
const lookingUp = () => new Promise<boolean>(() => undefined);

// The side column's Walkthrough Information section on a walkthrough's forum thread (ShowOwnerProgress), whose
// AskLoader looks the thread's walkthrough up, asks for its link, or shows the walkthrough's gamers and thanks
const meta = {
  title: 'UI/Ask Loader/AskLoader',
  render: ({ cancellable, onCancel, ...props }: Props, { loaded }) => (
    <div class="main middle">
      <main />
      <aside>
        <ShowOwnerProgress
          {...props}
          onCancel={cancellable ? onCancel : undefined}
          ownerProgress={(loaded.ownerProgress as OwnerProgress | null) ?? undefined}
        />
        <section class="red" />
      </aside>
    </div>
  ),
  args: {
    status: 'loading',
    cancellable: false,
    url: `${siteUrl}${new URL(walkthroughLink).pathname}`,
    onSave: fn(lookingUp),
    onChange: fn(),
    onCancel: fn()
  },
  argTypes: { status: { control: 'inline-radio', options: ['loading', 'ask', 'loaded'] } },
  // The walkthrough the loaded section shows, read whatever the status, so the control can switch to it
  loaders: [async () => ({ ownerProgress: await readWalkthrough() })]
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Its status from the controls: looking the walkthrough up, asking for its link, or the walkthrough loaded. Asking
// and cancellable is asking again from the loaded section's pencil: the section already says what it's for, and
// Cancel goes back
export const Loading: Story = { name: 'Status' };

// A link typed in and saved: the loader shows while it's looked up
export const LookingUp: Story = {
  args: { status: 'ask' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Walkthrough Url' }), walkthroughLink);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  }
};

// The game's link, which doesn't lead to a walkthrough: the form is back, with what was typed kept to fix
export const NotFound: Story = {
  args: { status: 'ask', onSave: fn(async () => false) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Walkthrough Url' }), gameLink);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  }
};
