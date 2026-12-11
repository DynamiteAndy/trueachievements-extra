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

// Changeable: the section given an action for its header's pencil
type Props = ComponentProps<typeof ShowOwnerProgress> & { changeable: boolean };

// The walkthrough's path, from the thread's "has now been published" post
const walkthroughPath = new URL(
  [...new DOMParser().parseFromString(threadPage, 'text/html').querySelectorAll<HTMLAnchorElement>('ul.posts a')][1]
    ?.href ?? siteUrl
).pathname;

// Digimon Survive's walkthrough read by the feature's own reader, as if fetched: its captured page given to the fetch
// cache under the story's own address (the reader reads only this site's pages), and taken out after
const readWalkthrough = async (): Promise<OwnerProgress | null> => {
  const url = new URL(walkthroughPath, window.location.href).href;
  await memoizedFetches.set(url, walkthroughPage);
  try {
    return await getOwnerProgress(url);
  } finally {
    await memoizedFetches.delete(url);
  }
};

// Over the linked walkthrough in the side column's Walkthrough Information section on a walkthrough's forum thread,
// once loaded (ShowOwnerProgress), its pencil asking for another link
const meta = {
  title: 'UI/Editable Header/EditableHeader',
  render: ({ changeable, onChange, ...props }: Props, { loaded }) => (
    <div class="main middle">
      <main />
      <aside>
        <ShowOwnerProgress
          {...props}
          onChange={changeable ? onChange : undefined}
          ownerProgress={(loaded.ownerProgress as OwnerProgress | null) ?? undefined}
        />
      </aside>
    </div>
  ),
  args: {
    status: 'loaded',
    url: `${siteUrl}${walkthroughPath}`,
    onSave: fn(async () => false),
    onChange: fn(),
    changeable: true
  },
  loaders: [async () => ({ ownerProgress: await readWalkthrough() })]
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// With its button; with changeable off in the controls, no action is given and the header shows no button
export const WithButton: Story = {};

// The click calls the section's onChange (the Actions panel)
export const Clicked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Change the walkthrough' }));
  }
};
