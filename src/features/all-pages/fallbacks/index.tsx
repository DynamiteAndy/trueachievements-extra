import { effect } from '@preact/signals';
import { blockedFetch } from '@ta-x-fetch';
import { showToast } from '@ta-x-ui';

import { blockedToast } from './blocked-toast';

// Tells the user each time a page a feature asked for was blocked, whatever the setting, so a feature never shows
// nothing without a word
export default (): (() => void) =>
  effect(() => {
    const blocked = blockedFetch.value;

    if (blocked) {
      showToast(blockedToast(blocked));
    }
  });
