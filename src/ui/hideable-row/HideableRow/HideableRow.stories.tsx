import { siteMarkup } from '@ta-x-storybook';
import myThreadsPage from '@ta-x-test-views/forum-thread-list/my-threads.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { applyThreadFilters } from '../../../features/forum/shared';

// The captured page's columns
const page = siteMarkup(myThreadsPage);

// My Threads with the thread filter applied for one keyword, by the forums' own filter: it hides each matching thread
// through hideRow, which renders a HideableRow into the thread's own parts; given back after
const MyThreads = ({ keyword }: { keyword: string }) => {
  useLayoutEffect(() => {
    let giveBack: (() => void) | undefined;
    let left = false;
    void applyThreadFilters([keyword]).then((undo) => (left ? undo() : (giveBack = undo)));

    return () => {
      left = true;
      giveBack?.();
    };
  }, [keyword]);

  // The site's markup, which Preact leaves as it is once rendered
  return <div class="main middle" dangerouslySetInnerHTML={{ __html: page }} />;
};

// My Threads, from a captured page, with the filter's keyword hiding its first thread ("List Of Free Content…"); the
// second is left as it is
const meta = {
  title: 'UI/Hideable Row/HideableRow',
  render: () => <MyThreads keyword="free" />
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Hidden to start with: the thread's content goes, leaving the reason and the eye to show it
export const Hidden: Story = {};

export const Shown: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /^Show or hide List Of Free Content/ }));
  }
};
