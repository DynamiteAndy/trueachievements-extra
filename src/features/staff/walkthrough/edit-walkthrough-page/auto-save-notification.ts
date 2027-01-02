import { httpIntercept } from '@ta-x-fetch';
import { AjaxRegex, signedInGamerId } from '@ta-x-site';
import { settings, whileSetting } from '@ta-x-storage';
import { showToast } from '@ta-x-ui';

import type { ToastMessage } from '@ta-x-ui';

import { autosaveWorked } from './autosave-worked';

const { editWalkthroughPage } = settings.staff.walkthrough;

// The toast saying how an autosave went
export const autosaveToast = (worked: boolean): ToastMessage => ({
  text: worked ? 'Autosave successful.' : 'Autosave failed.',
  type: worked ? 'success' : 'danger'
});

// On the edit page (the entry checks), says how each of the site's autosaves went, while the setting is on: applied
// live, so turning it off in the menu stops listening at once. Returns the stop
export const autoSaveNotification = (): (() => void) =>
  whileSetting(
    [editWalkthroughPage.autoSaveNotification],
    () => editWalkthroughPage.autoSaveNotification.value,
    () =>
      httpIntercept.onResponse(async ({ req, res }) => {
        if (!AjaxRegex.Test.autosave(req.url)) {
          return;
        }

        // The site answers an autosave sent signed out (in another tab, say) as it does one it saved
        if (!signedInGamerId()) {
          showToast({ text: "You're signed out. Sign in again in another tab before you press Save.", type: 'danger' });
          return;
        }

        showToast(autosaveToast(await autosaveWorked(res)));
      })
  );
