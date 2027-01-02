import { httpIntercept } from '@ta-x-fetch';
import { addPageScript } from '@ta-x-page';
import { AjaxRegex } from '@ta-x-site';
import { settings, whileSetting } from '@ta-x-storage';

import { autosaveWorked } from './autosave-worked';
import { runAutosave } from './run-autosave';

const { restartAutosave: setting } = settings.staff.walkthrough.editWalkthroughPage;

// As long as the site leaves between its own
const retryAfterMs = 30_000;

// On the edit page (the entry checks), tries again after an autosave fails, until one works, while the setting is on
// (applied live). The site sets off its next autosave only once one has worked, so without this a single
// failure stops them until the page is reloaded. Returns the stop
export const restartAutosave = (): (() => void) =>
  whileSetting(
    [setting],
    () => setting.value,
    () => {
      let retry: ReturnType<typeof setTimeout> | undefined;
      let stopped = false;

      const stopListening = httpIntercept.onResponse(async ({ req, res }) => {
        if (!AjaxRegex.Test.autosave(req.url)) {
          return;
        }

        const worked = await autosaveWorked(res);
        // One that worked has the site's next one coming, so ours would be a second round of them
        clearTimeout(retry);
        if (!worked && !stopped) {
          retry = setTimeout(() => addPageScript('ta-x-restart-autosave', runAutosave).remove(), retryAfterMs);
        }
      });

      return () => {
        stopped = true;
        stopListening();
        clearTimeout(retry);
      };
    }
  );
