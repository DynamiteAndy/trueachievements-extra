import { settings } from '@ta-x-storage';
import { settingsOn } from '@ta-x-storybook';
import gamesList from '@ta-x-test-views/games-list/in-and-not-in-collection.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addHighlightGamesNotInCollectionButton } from '../add-highlight-games-not-in-collection-button';

import { HighlightGamesNotInCollectionButton } from './HighlightGamesNotInCollectionButton';

const { addHighlightGamesNotInCollectionButton: setting } = settings.gamesList;

// The games list as the site lays it out, with the button added to its search and filter bar the way the page's entry
// adds it, and taken away after
const GamesListPage = () => {
  useLayoutEffect(addHighlightGamesNotInCollectionButton, []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: gamesList }} />
    </div>
  );
};

const meta = {
  title: 'Games List/HighlightGamesNotInCollectionButton',
  component: HighlightGamesNotInCollectionButton,
  render: () => <GamesListPage />,
  // The setting that adds the button, on for the story
  beforeEach: settingsOn(setting)
} satisfies Meta<typeof HighlightGamesNotInCollectionButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// The button, with the list in the site's striping
export const NotHighlighted: Story = {};

// The button is mounted once the feature has found the search and filter bar
const highlight: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.click(await canvas.findByRole('button', { name: 'Highlight games not in collection' }));
};

// The games not in the collection turned green
export const Highlighted: Story = { play: highlight };

// The setting turned off after a highlight: the button goes, and the rows get the site's striping back
export const TurnedOffAfterHighlight: Story = {
  play: async (context) => {
    await highlight(context);
    setting.value = false;
  }
};
