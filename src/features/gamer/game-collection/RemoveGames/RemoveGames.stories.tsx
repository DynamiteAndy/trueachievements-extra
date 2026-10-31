import { settings } from '@ta-x-storage';
import { answerFetches, settingsOn } from '@ta-x-storybook';
import gameList from '@ta-x-test-views/gamer-game-collection/list.html?raw';
import multiEditMenu from '@ta-x-test-views/gamer-game-collection/multi-edit-menu.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addRemoveGames } from '../add-remove-games';

import { RemoveGames } from './RemoveGames';

const { removeGames: setting } = settings.gamer.gameCollection;

// The game collection's multi game bar with its Edit values menu open, and the list under it, with Remove from
// collection added the way the page's entry adds it, and taken away after
const GameCollectionPage = () => {
  useLayoutEffect(() => {
    // The site shows the bar and the menu once Multi game is picked and Edit values clicked
    document.querySelector('.multi')?.classList.remove('displaynone');
    document.querySelector<HTMLElement>('#btnMultiEditEdit_Options')?.style.removeProperty('display');
    return addRemoveGames();
  }, []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: multiEditMenu + gameList }} />
    </div>
  );
};

type SiteScripts = {
  GameCollection?: { ClearSelectedMultiEdit: () => void };
  AJAXList?: { FilterList: (list: string, reset: boolean) => void };
};

// The site's scripts the hidden reload link calls, standing in for them: the list reloads without the games whose
// removal the site answered, as the site's own reload shows them gone. Put back after
const reloadLikeTheSite = (): (() => void) => {
  const site = window as unknown as SiteScripts;
  const before = { GameCollection: site.GameCollection, AJAXList: site.AJAXList, fetch: window.fetch };
  const removed: string[] = [];

  window.fetch = async (input, init) => {
    const response = await before.fetch(input, init);
    const url = String(input instanceof Request ? input.url : input);
    if (response.ok && url.includes('/ajaxfunctions.aspx/GameCollection_UpdateGame')) {
      removed.push(
        (JSON.parse(init?.body as string) as { GameCollection_Data: { GameID: string } }).GameCollection_Data.GameID
      );
    }
    return response;
  };
  site.GameCollection = { ClearSelectedMultiEdit: () => undefined };
  site.AJAXList = {
    FilterList: () => {
      const list = document.querySelector('table.maintable');
      const reloaded = list?.cloneNode(true) as HTMLTableElement | undefined;
      for (const id of removed) {
        reloaded?.querySelector(`#chkMultiEdit_${id}`)?.closest('tr')?.remove();
      }
      if (list && reloaded) {
        list.replaceWith(reloaded);
      }
    }
  };

  return () => {
    window.fetch = before.fetch;
    site.GameCollection = before.GameCollection;
    site.AJAXList = before.AJAXList;
  };
};

const meta = {
  title: 'Gamer/GameCollection/RemoveGames',
  component: RemoveGames,
  render: () => <GameCollectionPage />,
  // The setting that adds the button, on for the story, signed in as the collection's own gamer (the site's GamerID
  // cookie, the fixture's #txtGamerID) since the button only shows on your own collection, and the removal answered as
  // the site does; all put back after
  beforeEach: [
    settingsOn(setting),
    () => {
      document.cookie = 'GamerID=96119; path=/';
      return () => {
        document.cookie = 'GamerID=; path=/; max-age=0';
      };
    },
    () => answerFetches({ '/ajaxfunctions.aspx/GameCollection_UpdateGame': '{"d":null}' }),
    () => reloadLikeTheSite()
  ]
} satisfies Meta<typeof RemoveGames>;

export default meta;

type Story = StoryObj<typeof meta>;

// Ticks games as the site's own checkboxes would, then clicks Remove from collection
const removeSelected =
  (...ids: string[]): NonNullable<Story['play']> =>
  async ({ canvas, userEvent }) => {
    const button = await canvas.findByRole('button', { name: 'Remove from collection' });
    const selected = document.querySelector<HTMLInputElement>('#txtSelectedGameIDs');
    if (selected) {
      selected.value = ids.join(',');
    }
    await userEvent.click(button);
  };

// Answers the removal request with the given response in place of the meta's success, put back after
const answerRemoval =
  (answer: () => Promise<Response>): (() => () => void) =>
  () => {
    const fetchBefore = window.fetch;
    window.fetch = (input, init) =>
      String(input instanceof Request ? input.url : input).includes('/ajaxfunctions.aspx/GameCollection_UpdateGame')
        ? answer()
        : fetchBefore(input, init);
    return () => {
      window.fetch = fetchBefore;
    };
  };

// The button in the Edit values menu, under the site's "Changes are saved automatically"
export const Menu: Story = {};

// Clicked with no game selected
export const NothingSelected: Story = { play: removeSelected() };

// A started game (Metal Gear Solid HD Edition) and one not in the list on this page selected: nothing is sent
export const NoneRemovable: Story = { play: removeSelected('4142', '999') };

// Two games not started and a started one selected: the two are removed, the started one left in
export const Removed: Story = { play: removeSelected('12728', '12766', '4142') };

// Two games not started selected, the site yet to answer the first removal: the progress line stays up
export const Removing: Story = {
  beforeEach: answerRemoval(() => new Promise<Response>(() => {})),
  play: removeSelected('12728', '12766')
};

// A game not started selected and the site refusing its removal
export const Failed: Story = {
  beforeEach: answerRemoval(() => Promise.resolve(new Response('', { status: 500 }))),
  play: removeSelected('12728')
};
