import { mount, waitForElement } from '@ta-x-page';
import { signedInGamerId } from '@ta-x-site';
import { settings, whileSetting } from '@ta-x-storage';

import { RemoveGames } from './RemoveGames';

const { removeGames: setting } = settings.gamer.gameCollection;

// Whether the collection on the page is the signed-in gamer's: the site keeps its gamer's id in a hidden field. A
// removal always goes to the signed-in gamer's collection, so on anyone else's it would remove the wrong games
const ownCollection = (): boolean => {
  const gamerId = signedInGamerId();
  return !!gamerId && document.querySelector<HTMLInputElement>('#txtGamerID')?.value === gamerId;
};

// Adds Remove from collection to the multi game Edit values menu, under the site's "Changes are saved automatically"
// since it's not one of the values it means, while the setting is on: applied live. Only on the signed-in gamer's own
// collection. Returns the stop
export const addRemoveGames = (): (() => void) =>
  whileSetting(
    [setting],
    () => setting.value,
    async (aborted) => {
      const information = await waitForElement('#btnMultiEditEdit_Options > li.information', { signal: aborted });
      if (!information?.parentNode || aborted.aborted || !ownCollection()) {
        return undefined;
      }

      return mount(<RemoveGames />, information.parentNode, information.nextSibling).unmount;
    }
  );
