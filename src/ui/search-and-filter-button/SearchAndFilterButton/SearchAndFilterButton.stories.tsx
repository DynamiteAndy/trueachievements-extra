import { settings } from '@ta-x-storage';
import { settingsOn, siteMarkup } from '@ta-x-storybook';
import gamesListPage from '@ta-x-test-views/games-list/in-and-not-in-collection.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addHighlightGamesNotInCollectionButton } from '../../../features/games-list/add-highlight-games-not-in-collection-button';

// The captured games list: its search and filter bar, and the list
const page = siteMarkup(gamesListPage, 'body');

// The games list with its Highlight games not in collection button, added last in the bar by the games list's own
// feature while its setting is on; taken away after
const GamesList = () => {
  useLayoutEffect(() => addHighlightGamesNotInCollectionButton(), []);

  return (
    <div class="main middle">
      {/* The site's markup, which Preact leaves as it is once rendered */}
      <main dangerouslySetInnerHTML={{ __html: page }} />
    </div>
  );
};

const meta = {
  title: 'UI/Search And Filter Button/SearchAndFilterButton',
  render: () => <GamesList />,
  beforeEach: settingsOn(settings.gamesList.addHighlightGamesNotInCollectionButton)
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheBar: Story = {};

// The click runs the button's feature (the games not in the collection turn green), without the link's jump to the top
// of the page
export const Clicked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Highlight games not in collection' }));
  }
};
