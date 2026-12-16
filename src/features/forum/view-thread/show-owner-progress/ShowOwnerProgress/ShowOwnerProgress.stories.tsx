import { memoizedFetches } from '@ta-x-fetch';
import { siteUrl } from '@ta-x-site';
import digimonSurvive from '@ta-x-test-views/game-walkthrough/digimon-survive.html?raw';
import mirrorsEdge from '@ta-x-test-views/game-walkthrough/mirrors-edge.html?raw';
import { fn } from 'storybook/test';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { getOwnerProgress } from '../find-owner-progress';

import { ShowOwnerProgress, type OwnerProgress } from './ShowOwnerProgress';

// Changing (the story's own arg): the pencil clicked, so asking for another link with Cancel back to the one shown
type Props = ComponentProps<typeof ShowOwnerProgress> & { changing: boolean };

// A captured walkthrough page read by the feature's own reader, as if fetched: given to the fetch cache under the
// story's own address (the page stands in for the site, whose pages alone the reader reads), and taken out after
const readWalkthrough = async (path: string, page: string): Promise<OwnerProgress | null> => {
  const url = new URL(path, window.location.href).href;
  await memoizedFetches.set(url, page);
  try {
    return await getOwnerProgress(url);
  } finally {
    await memoizedFetches.delete(url);
  }
};

const mirrorsEdgePath = '/game/Mirrors-Edge/walkthrough';
const digimonSurvivePath = '/game/Digimon-Survive/walkthrough';

// In the side column, before its first full section, as the feature adds it on a walkthrough's discussion thread
const meta = {
  title: 'Forum/View Thread/Show Owner Progress/ShowOwnerProgress',
  component: ShowOwnerProgress,
  render: ({ changing, onCancel, ...props }: Props, { loaded }) => (
    <div class="main middle">
      <main />
      <aside>
        <ShowOwnerProgress
          {...props}
          onCancel={changing ? onCancel : undefined}
          ownerProgress={(loaded.ownerProgress as OwnerProgress | null) ?? undefined}
        />
      </aside>
    </div>
  ),
  args: { onSave: fn(async () => false), onChange: fn(), onCancel: fn(), changing: false },
  argTypes: {
    status: { control: 'inline-radio', options: ['loading', 'ask', 'loaded'] },
    ownerProgress: { table: { disable: true } }
  }
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// Mirror's Edge's walkthrough: its gamers involved and its thanks, with the link to change. Its status control shows it
// looking the walkthrough up (loading) or asking for the link (ask: with Changing on, Cancel goes back to this one)
export const Loaded: Story = {
  args: { status: 'loaded', url: `${siteUrl}${mirrorsEdgePath}` },
  loaders: [async () => ({ ownerProgress: await readWalkthrough(mirrorsEdgePath, mirrorsEdge) })]
};

// Digimon Survive's walkthrough, with fewer gamers involved
export const LoadedFewerGamers: Story = {
  args: { status: 'loaded', url: `${siteUrl}${digimonSurvivePath}` },
  loaders: [async () => ({ ownerProgress: await readWalkthrough(digimonSurvivePath, digimonSurvive) })]
};
