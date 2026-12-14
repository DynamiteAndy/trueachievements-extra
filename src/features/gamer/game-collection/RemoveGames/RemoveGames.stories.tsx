import { counted } from '@ta-x-lib';
import { waitForElement } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { answerFetches, choice, eachRun, settingsOn, siteMarkup, whatsDone } from '@ta-x-storybook';
import removal from '@ta-x-test-views/gamer-game-collection/remove-game.json';
import collectionPage from '@ta-x-test-views/gamer-game-collection/story-games-multi-edit.html?raw';
import { toast, toastMessage } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addRemoveGames } from '../add-remove-games';

import { resultShown } from './RemoveGames';

const { removeGames: setting } = settings.gamer.gameCollection;

// The capture's games: Pocket League Story started (10 / 10), Cafe Master Story and Dream Park Story not; 999 isn't in
// the list on this page
const started = '12767';
const cafeMasterStory = '14327';
const dreamParkStory = '15041';
const notOnThisPage = '999';

// The Edit values menu opened, then Remove from collection clicked with some games selected, and how the site answers
// the removals. Each runs again when the control changes, which remounts the page, so it's an arg rather than a play
// function
const actions = {
  nothing: 'Nothing: the Edit values menu closed',
  menuOpened: 'Edit values clicked: Remove from collection under its values',
  nothingSelected: 'Remove clicked, no game selected: asks for one',
  noneRemovable: 'Remove clicked, a started game and one not on this page selected: nothing is sent',
  removed: 'Remove clicked, two games not started and a started one selected: the started one is left in',
  removing: 'Remove clicked, two games not started selected: the site yet to answer the first',
  failed: 'Remove clicked, a game not started selected: the site refuses its removal'
} as const;

type Action = keyof typeof actions;

const selected: Record<Action, string[] | undefined> = {
  nothing: undefined,
  menuOpened: undefined,
  nothingSelected: [],
  noneRemovable: [started, notOnThisPage],
  removed: [cafeMasterStory, dreamParkStory, started],
  removing: [cafeMasterStory, dreamParkStory],
  failed: [cafeMasterStory]
};

// How the site answers a removal, where it doesn't answer as the meta's success
const answers: Partial<Record<Action, () => Promise<Response>>> = {
  removing: () => new Promise<Response>(() => {}),
  failed: () => Promise.resolve(new Response('', { status: 500 }))
};

const removalUrl = '/ajaxfunctions.aspx/GameCollection_UpdateGame';
const isRemoval = (input: RequestInfo | URL): boolean =>
  String(input instanceof Request ? input.url : input).includes(removalUrl);

// The action the page now showing does, for the fetch stand-in (meta's beforeEach) to answer its removals, and the
// games whose removal the site answered there, for the reload to leave out
const showing: { action: Action; removed: string[] } = { action: 'nothing', removed: [] };

// The site's clear: no game ticked or in the selected games' ids field, and the count back to none. The count's clear
// link and the stand-in for the site's script the hidden reload link calls both use it
const clearSelection = (root: ParentNode) => {
  root.querySelectorAll<HTMLInputElement>('input[id^="chkMultiEdit"]').forEach((box) => {
    box.checked = false;
  });
  const field = root.querySelector<HTMLInputElement>('#txtSelectedGameIDs');
  if (field) {
    field.value = '';
  }
  const count = root.querySelector('.selected-count span');
  if (count) {
    count.textContent = '0 games selected - ';
  }
};

// The site's scripts behind the page's own menus and multi edit ticks, standing in for them (the capture drops their
// onclick attributes, and Storybook hasn't the scripts): Edit values shows or hides its menu, ticking a game adds it to
// or takes it from the selected games' ids field and the count, the tick in the list's header selects every game or
// none, and the count's clear unticks them all, as live. View and Filter does nothing: its filters need the site's list
// scripts. Returns what selects games (ticking those on the page; one not on it goes straight into the field and the
// count, as the site keeps those across its pages) and what takes them away
const multiEditLikeTheSite = (page: HTMLElement): { select: (ids: string[]) => void; takeAway: () => void } => {
  const field = page.querySelector<HTMLInputElement>('#txtSelectedGameIDs');
  const count = page.querySelector('.selected-count span');
  const gameBoxes = () => [...page.querySelectorAll<HTMLInputElement>('input[id^="chkMultiEdit_"]')];
  const show = (ids: string[]) => {
    if (field) {
      field.value = ids.join(',');
    }
    if (count) {
      count.textContent = `${counted(ids.length, 'game')} selected - `;
    }
  };
  const selectedIds = () => (field?.value ?? '').split(',').filter(Boolean);
  const idOf = (box: HTMLInputElement) => box.id.replace('chkMultiEdit_', '');

  const onClick = (event: MouseEvent) => {
    if ((event.target as Element).closest('.selected-count a')) {
      clearSelection(page);
      return;
    }
    const button = (event.target as Element).closest<HTMLElement>('a.menubutton[id]');
    if (button) {
      event.preventDefault();
    }
    const menu = button?.id === 'btnMultiEditEdit' && page.querySelector<HTMLElement>('#btnMultiEditEdit_Options');
    if (button && menu) {
      const dropped = button.classList.toggle('dropped');
      menu.style.display = dropped ? '' : 'none';
    }
  };
  const onChange = (event: Event) => {
    const box = event.target as HTMLInputElement;
    if (box.id === 'chkMultiEditSelectAll') {
      gameBoxes().forEach((game) => {
        game.checked = box.checked;
      });
      show(box.checked ? gameBoxes().map(idOf) : []);
    } else if (box.id.startsWith('chkMultiEdit_')) {
      const others = selectedIds().filter((id) => id !== idOf(box));
      show(box.checked ? [...others, idOf(box)] : others);
    }
  };
  page.addEventListener('click', onClick);
  page.addEventListener('change', onChange);

  return {
    select: (ids) => {
      gameBoxes()
        .filter((box) => ids.includes(idOf(box)) && !box.checked)
        .forEach((box) => box.click());
      show(ids);
    },
    takeAway: () => {
      page.removeEventListener('click', onClick);
      page.removeEventListener('change', onChange);
    }
  };
};

// The game collection as captured (searched for "Story", in multi edit with its Edit values menu open), with Remove
// from collection added the way the page's entry adds it, then the action done; taken away after
const GameCollectionPage = ({ action }: { action: Action }) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    showing.action = action;
    showing.removed = [];
    const removeButton = addRemoveGames();
    const page = main.current;
    const scripts = page && multiEditLikeTheSite(page);
    const stop = new AbortController();

    // Captured with the menu open: a click closes it
    if (action === 'nothing') {
      page?.querySelector<HTMLElement>('#btnMultiEditEdit')?.click();
    }

    const ids = selected[action];
    if (page && scripts && ids) {
      // Selects the games as a reader would, then clicks the button once the feature has mounted it
      void waitForElement('.ta-x-remove-games a.button', { root: page, signal: stop.signal }).then((button) => {
        if (button) {
          scripts.select(ids);
          button.click();
        }
      });
    }

    return () => {
      stop.abort();
      scripts?.takeAway();
      removeButton();
      toastMessage.value = null;
    };
  }, [action]);

  return (
    <div
      ref={main}
      key={action}
      class="main middle no-aside"
      dangerouslySetInnerHTML={{ __html: siteMarkup(collectionPage) }}
    />
  );
};

type SiteScripts = {
  GameCollection?: { ClearSelectedMultiEdit: () => void };
  AJAXList?: { FilterList: (list: string, reset: boolean) => void };
};

// The site's scripts the hidden reload link calls, standing in for them: the selection's cleared and the list reloads
// without the games whose removal the site answered, as the site's own reload shows them gone. A removal's answered
// as the action showing says, else as the success under it. Put back after
const reloadLikeTheSite = (): (() => void) => {
  const site = window as unknown as SiteScripts;
  const before = { GameCollection: site.GameCollection, AJAXList: site.AJAXList, fetch: window.fetch };

  window.fetch = async (input, init) => {
    const answer = isRemoval(input) && answers[showing.action];
    const response = await (answer ? answer() : before.fetch(input, init));
    if (response.ok && isRemoval(input)) {
      showing.removed.push(
        (JSON.parse(init?.body as string) as { GameCollection_Data: { GameID: string } }).GameCollection_Data.GameID
      );
    }
    return response;
  };
  site.GameCollection = { ClearSelectedMultiEdit: () => clearSelection(document) };
  site.AJAXList = {
    FilterList: () => {
      const list = document.querySelector('table.maintable');
      const reloaded = list?.cloneNode(true) as HTMLTableElement | undefined;
      for (const id of showing.removed) {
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

interface StoryArgs {
  action: Action;
}

// The button in the Edit values menu, under the site's "Changes are saved automatically", and what clicking it shows
// in the toast: a progress toast naming the game being removed with the site's bar filling, then the result
const meta = {
  title: 'Gamer/GameCollection/RemoveGames',
  parameters: { sitePage: collectionPage },
  render: ({ action }: StoryArgs) => <GameCollectionPage action={action} />,
  // The setting that adds the button, on for the story, signed in as the collection's own gamer (the site's GamerID
  // cookie, the capture's #txtGamerID, 0) since the button only shows on your own collection, and the removal answered
  // as the site does; all put back after
  beforeEach: [
    settingsOn(setting),
    eachRun(() => {
      document.cookie = 'GamerID=0; path=/';
      return () => {
        document.cookie = 'GamerID=; path=/; max-age=0';
      };
    }),
    // The site's answer, recorded removing a game
    eachRun(() => answerFetches({ [removalUrl]: removal[0]?.body ?? '' })),
    eachRun(() => reloadLikeTheSite()),
    // The toast it reports in, mounted as the userscript mounts it, its result held long enough to look at
    eachRun(async () => {
      const removeToast = await toast();
      const shownBefore = resultShown.ms;
      resultShown.ms = 10 * 60 * 1000;
      return () => {
        resultShown.ms = shownBefore;
        toastMessage.value = null;
        removeToast();
      };
    })
  ],
  args: { action: 'menuOpened' } as StoryArgs,
  argTypes: {
    action: choice('State', whatsDone, actions)
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheEditValuesMenu: Story = {};
