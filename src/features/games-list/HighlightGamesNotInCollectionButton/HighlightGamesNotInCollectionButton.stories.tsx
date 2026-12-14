import { waitForElement } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { choice, settingsOn, siteMarkup, siteMenus, whatsDone, withSiteMenuCss } from '@ta-x-storybook';
import gamesList from '@ta-x-test-views/games-list/games-a-to-z-in-and-not-in-collection.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addHighlightGamesNotInCollectionButton } from '../add-highlight-games-not-in-collection-button';

const { addHighlightGamesNotInCollectionButton: setting } = settings.gamesList;

// What's done once the button is there. Each runs again when the control changes, which remounts the page, so it's an
// arg rather than a play function
const states = {
  notHighlighted: "Nothing: the list in the site's striping",
  highlighted: 'Clicked: the games not in the collection turned green',
  turnedOffAfterHighlight:
    "Clicked, then the setting turned off: the button goes, the rows get the site's striping back"
} as const;

type State = keyof typeof states;

// The games list as captured (two games in the collection, two not), with the button added to its search and filter
// bar the way the page's entry adds it, then the state's clicks; taken away after. The setting's turned back on first,
// as the state before may have turned it off (the meta's beforeEach puts it back)
const GamesListPage = ({ state }: { state: State }) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    setting.value = true;
    const stopMenus = main.current ? siteMenus(main.current) : undefined;
    const removeButton = addHighlightGamesNotInCollectionButton();
    const stop = new AbortController();
    if (state !== 'notHighlighted') {
      // Once the feature has mounted the button
      void waitForElement('.ta-x-not-in-collection-button', { root: main.current, signal: stop.signal }).then(
        (button) => {
          button?.click();
          if (button && state === 'turnedOffAfterHighlight') {
            setting.value = false;
          }
        }
      );
    }

    return () => {
      stop.abort();
      stopMenus?.();
      removeButton();
    };
  }, [state]);

  return <div ref={main} key={state} class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(gamesList) }} />;
};

interface StoryArgs {
  state: State;
}

const meta = {
  title: 'Games List/HighlightGamesNotInCollectionButton',
  parameters: { sitePage: withSiteMenuCss(gamesList) },
  render: ({ state }: StoryArgs) => <GamesListPage state={state} />,
  // The setting that adds the button, on for the story
  beforeEach: settingsOn(setting),
  args: { state: 'notHighlighted' } as StoryArgs,
  argTypes: {
    state: choice('State', whatsDone, states)
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSearchAndFilterBar: Story = {};
