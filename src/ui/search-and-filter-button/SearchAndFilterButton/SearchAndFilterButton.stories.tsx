import { waitForElement } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { settingsOn, siteMarkup, toggle } from '@ta-x-storybook';
import gamesListPage from '@ta-x-test-views/games-list/games-a-to-z-in-and-not-in-collection.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addHighlightGamesNotInCollectionButton } from '../../../features/games-list/add-highlight-games-not-in-collection-button';

// The captured games list: its search and filter bar, and the list
const page = siteMarkup(gamesListPage);

// The games list with its Highlight games not in collection button, added last in the bar by the games list's own
// feature while its setting is on, and clicked when `clicked` is set; taken away after. Remounted when it changes
const GamesList = ({ clicked }: StoryArgs) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const removeButton = addHighlightGamesNotInCollectionButton();
    const stop = new AbortController();
    if (clicked) {
      // Once the feature has mounted the button
      void waitForElement('.ta-x-not-in-collection-button', { root: main.current, signal: stop.signal }).then(
        (button) => button?.click()
      );
    }
    return () => {
      stop.abort();
      removeButton();
    };
  }, [clicked]);

  // The site's markup, which Preact leaves as it is once rendered
  return <div ref={main} key={String(clicked)} class="main middle" dangerouslySetInnerHTML={{ __html: page }} />;
};

interface StoryArgs {
  // The click runs the button's feature (the games not in the collection turn green), without the link's jump to the
  // top of the page
  clicked: boolean;
}

const meta = {
  title: 'UI/Search And Filter Button/SearchAndFilterButton',
  parameters: { sitePage: gamesListPage },
  render: ({ clicked }: StoryArgs) => <GamesList clicked={clicked} />,
  beforeEach: settingsOn(settings.gamesList.addHighlightGamesNotInCollectionButton),
  args: { clicked: false } as StoryArgs,
  argTypes: {
    clicked: toggle('State', 'Button clicked')
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheBar: Story = {};
