import { memoizedFetches } from '@ta-x-fetch';
import madRiders from '@ta-x-test-views/game-walkthrough/mad-riders-single-page.html?raw';
import mirrorsEdge from '@ta-x-test-views/game-walkthrough/mirrors-edge.html?raw';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { getOwnerProgress } from '../find-owner-progress';
import { ShowOwnerProgress } from '../ShowOwnerProgress';

import { WalkthroughEditors } from './WalkthroughEditors';

type Props = ComponentProps<typeof WalkthroughEditors>;

// A captured walkthrough page's gamers involved, read by the feature's own reader as if fetched: given to the fetch
// cache under the story's own address (the page stands in for the site, whose pages alone the reader reads), and taken
// out after
const readEditors = async (path: string, page: string): Promise<Props['rows']> => {
  const url = new URL(path, window.location.href).href;
  await memoizedFetches.set(url, page);
  try {
    return (await getOwnerProgress(url))?.editors ?? [];
  } finally {
    await memoizedFetches.delete(url);
  }
};

// In its section, loaded, as ShowOwnerProgress shows it in the side column (without the thanks, to show the list alone)
const meta = {
  title: 'Forum/View Thread/Show Owner Progress/WalkthroughEditors',
  component: WalkthroughEditors,
  render: (_props: Props, { loaded }) => (
    <div class="main middle">
      <main />
      <aside>
        <ShowOwnerProgress
          status="loaded"
          ownerProgress={{ editors: (loaded.rows as Props['rows'] | undefined) ?? [], thanks: null }}
          onSave={async () => false}
        />
      </aside>
    </div>
  ),
  args: { rows: [] }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Mirror's Edge: each picture linked to its gamer, all but one marked as the site marks them
export const LinkedPictures: Story = {
  loaders: [async () => ({ rows: await readEditors('/game/Mirrors-Edge/walkthrough', mirrorsEdge) })]
};

// Mad Riders' single-page walkthrough: bare pictures, its gamer links rel="nofollow"
export const BarePictures: Story = {
  loaders: [async () => ({ rows: await readEditors('/game/Mad-Riders/walkthrough', madRiders) })]
};
