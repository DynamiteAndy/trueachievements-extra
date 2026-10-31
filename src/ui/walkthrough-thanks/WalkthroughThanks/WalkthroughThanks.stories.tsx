import { memoizedFetches } from '@ta-x-fetch';
import { siteUrl } from '@ta-x-site';
import walkthroughPage from '@ta-x-test-views/game-walkthrough/digimon-survive.html?raw';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { getOwnerProgress } from '../../../features/forum/view-thread/show-owner-progress/find-owner-progress';
import {
  ShowOwnerProgress,
  type OwnerProgress
} from '../../../features/forum/view-thread/show-owner-progress/ShowOwnerProgress';

type Props = ComponentProps<typeof ShowOwnerProgress>;

// The address the captured walkthrough page was fetched from (its capture header)
const walkthroughPath = '/game/Digimon-Survive/walkthrough';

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

// After the walkthrough's gamers in the side column's Walkthrough Information section on a walkthrough's forum thread,
// once loaded (ShowOwnerProgress); the walkthrough preview's Walkthrough Thanks section shows it too (Section's story)
const meta = {
  title: 'UI/Walkthrough Thanks/WalkthroughThanks',
  render: (props: Props, { loaded }) => (
    <div class="main middle">
      <main />
      <aside>
        <ShowOwnerProgress {...props} ownerProgress={(loaded.ownerProgress as OwnerProgress | null) ?? undefined} />
      </aside>
    </div>
  ),
  args: { status: 'loaded', url: `${siteUrl}${walkthroughPath}`, onSave: fn(async () => false), onChange: fn() },
  loaders: [async () => ({ ownerProgress: await readWalkthrough() })]
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromWalkthroughPage: Story = {};
