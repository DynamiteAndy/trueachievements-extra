import { waitForElement } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { choice, settingsOn, siteMarkup, whatsDone } from '@ta-x-storybook';
import achievementList from '@ta-x-test-views/gamer-achievements/recent-achievements-three-games.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addGroupByGameButton } from '../add-group-by-game-button';

const { addGroupByGameButton: setting } = settings.gamer.achievements;

// What's done once the button is there. Each runs again when the control changes, which remounts the page, so it's an
// arg rather than a play function
const states = {
  notGrouped: "Nothing: the list in the site's order",
  grouped: 'Clicked: the achievements sorted by game and restriped',
  turnedOffAfterGrouping: "Clicked, then the setting turned off: the button goes, the rows back in the site's order"
} as const;

type State = keyof typeof states;

// A gamer's achievement list as captured (Metal Gear Solid HD Collection's rows split by Area 86's), with the button
// added to its search and filter bar the way the page's entry adds it, then the state's clicks; taken away after. The
// setting's turned back on first, as the state before may have turned it off (the meta's beforeEach puts it back)
const GamerAchievementsPage = ({ state }: { state: State }) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    setting.value = true;
    const removeButton = addGroupByGameButton();
    const stop = new AbortController();
    if (state !== 'notGrouped') {
      // Once the feature has mounted the button
      void waitForElement('.ta-x-group-by-game-button', { root: main.current, signal: stop.signal }).then((button) => {
        button?.click();
        if (button && state === 'turnedOffAfterGrouping') {
          setting.value = false;
        }
      });
    }

    return () => {
      stop.abort();
      removeButton();
    };
  }, [state]);

  return (
    <div ref={main} key={state} class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(achievementList) }} />
  );
};

interface StoryArgs {
  state: State;
}

const meta = {
  title: 'Gamer/Achievements/GroupByGameButton',
  parameters: { sitePage: achievementList },
  render: ({ state }: StoryArgs) => <GamerAchievementsPage state={state} />,
  // The setting that adds the button, on for the story
  beforeEach: settingsOn(setting),
  args: { state: 'notGrouped' } as StoryArgs,
  argTypes: {
    state: choice('State', whatsDone, states)
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSearchAndFilterBar: Story = {};
