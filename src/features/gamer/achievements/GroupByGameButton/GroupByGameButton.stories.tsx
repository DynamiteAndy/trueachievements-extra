import { settings } from '@ta-x-storage';
import { settingsOn } from '@ta-x-storybook';
import achievementList from '@ta-x-test-views/gamer-achievements/three-games-interleaved.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addGroupByGameButton } from '../add-group-by-game-button';

import { GroupByGameButton } from './GroupByGameButton';

const { addGroupByGameButton: setting } = settings.gamer.achievements;

// A gamer's achievement list as the site lays it out, with the button added to its search and filter bar the way the
// page's entry adds it, and taken away after
const GamerAchievementsPage = () => {
  useLayoutEffect(addGroupByGameButton, []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: achievementList }} />
    </div>
  );
};

const meta = {
  title: 'Gamer/Achievements/GroupByGameButton',
  component: GroupByGameButton,
  render: () => <GamerAchievementsPage />,
  // The setting that adds the button, on for the story
  beforeEach: settingsOn(setting)
} satisfies Meta<typeof GroupByGameButton>;

export default meta;

type Story = StoryObj<typeof meta>;

// The button is mounted once the feature has found the search and filter bar
const group: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.click(await canvas.findByRole('button', { name: 'Group achievements by game' }));
};

// The button, with the list in the site's order
export const NotGrouped: Story = {};

// The achievements sorted by game and restriped
export const Grouped: Story = { play: group };

// The setting turned off after grouping: the button goes, and the rows go back to the site's order and striping
export const TurnedOffAfterGrouping: Story = {
  play: async (context) => {
    await group(context);
    setting.value = false;
  }
};
