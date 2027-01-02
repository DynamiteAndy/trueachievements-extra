import { waitForElement } from '@ta-x-page';
import { siteMarkup, toggle } from '@ta-x-storybook';
import myThreadsPage from '@ta-x-test-views/forum-thread-list/my-threads-filtered.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { applyThreadFilters } from '../../../features/forum/shared';

// The captured page's columns
const page = siteMarkup(myThreadsPage);

// My Threads with the thread filter applied for one keyword, by the forums' own filter: it hides each matching thread
// through hideRow, which renders a HideableRow into the thread's own parts; given back after. Shown: the first hidden
// thread's eye clicked
const MyThreads = ({ keyword, shown }: { keyword: string; shown: boolean }) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let giveBack: (() => void) | undefined;
    let left = false;
    const clicks = new AbortController();
    void applyThreadFilters([keyword]).then((undo) => (left ? undo() : (giveBack = undo)));
    if (shown) {
      void waitForElement('[aria-label^="Show or hide"]', { root: main.current, signal: clicks.signal }).then((eye) =>
        eye?.click()
      );
    }

    return () => {
      left = true;
      clicks.abort();
      giveBack?.();
    };
  }, [keyword, shown]);

  // The site's markup, which Preact leaves as it is once rendered
  return <div ref={main} key={String(shown)} class="main middle" dangerouslySetInnerHTML={{ __html: page }} />;
};

interface StoryArgs {
  shown: boolean;
}

// My Threads, from a captured page, with the filter's keyword hiding its two "Free" threads (List Of Free Content and
// its DISCUSSION thread); the other two are left as they are
const meta = {
  title: 'UI/Hideable Row/HideableRow',
  parameters: { sitePage: myThreadsPage },
  render: ({ shown }: StoryArgs) => <MyThreads keyword="free" shown={shown} />,
  args: { shown: false } as StoryArgs,
  argTypes: {
    shown: toggle('State', "The first hidden thread's eye clicked")
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// Hidden to start with: the thread's content goes, leaving the reason and the eye to show it
export const OnMyThreads: Story = {};
