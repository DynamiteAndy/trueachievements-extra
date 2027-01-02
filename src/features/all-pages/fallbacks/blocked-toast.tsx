import { settings } from '@ta-x-storage';

import type { BlockedFetch } from '@ta-x-fetch';
import type { ToastMessage } from '@ta-x-ui';

// The toast about a page Cloudflare's check kept from a feature. It links the page by its address, so the user can pass
// the check there, and stays until dismissed, as it's the only place they learn which page it was. It points to the
// setting only while the setting is off: a request a background tab can't make (not a plain page load) is blocked with
// it on too
export const blockedToast = ({ url, triedTab }: BlockedFetch): ToastMessage => {
  const { pathname, search } = new URL(url);
  const page = (
    <a href={url} target="_blank" rel="noopener">
      {pathname}
      {search}
    </a>
  );

  let text;
  if (triedTab) {
    text = (
      <>
        TrueAchievements' check stopped {page} loading, even in a background tab. Open it to pass the check, then
        reload.
      </>
    );
  } else if (settings.allPages.fallbacks.backgroundTab.peek()) {
    text = <>TrueAchievements' check stopped {page} loading. Open it to pass the check, then reload.</>;
  } else {
    text = (
      <>
        TrueAchievements' check stopped {page} loading. Open it to pass the check, then reload, or turn on Load Blocked
        Pages In A Background Tab under General, Fallbacks in the settings.
      </>
    );
  }

  return { text, type: 'warning', untilDismissed: true };
};
