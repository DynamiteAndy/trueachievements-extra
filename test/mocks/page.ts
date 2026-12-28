import { toastMessage } from '@ta-x-ui';
import { act } from 'preact/test-utils';

import { settingsMenuOpen } from '../../src/features/all-pages/settings-menu/settings-menu-open';
import { pickedGuides } from '../../src/features/game/extra-guides/picked-guides';
import { copiedReviewCounts } from '../../src/features/game/extra-reviews/copied-review-counts';
import { forgetReviewLinkReads } from '../../src/features/game/extra-reviews/review-site-links';
import { forgetImportTurns } from '../../src/features/game/shared/guide-sites/link-imports';
import { forgetWalkthroughMayHaveChanged } from '../../src/features/staff/walkthrough/shared/postback-command';
import { clearPageAttributes, defaultUrl } from '../support/blank-page';

// Each test starts on an empty page (setHtml loads a fixture into it), its <head> too (a stylesheet left there would style every later spec's page), at happy-dom's own address, with nothing marked on <html> or <body>, with no toast message waiting, no guide picked for an achievement, no copied reviews counted or review links read for the Reviews tab, no import waiting its turn, and no answer kept on whether a walkthrough may have changed: page-wide
// state a test leaves behind, which would otherwise show up in the next. Mounts unmount themselves when their test ends (mountInPage, mountForTest), before this runs
beforeEach(() => {
  document.body?.replaceChildren();
  document.head?.replaceChildren();
  clearPageAttributes();
  window.location.href = defaultUrl;
  toastMessage.value = null;
  pickedGuides.value = {};
  copiedReviewCounts.value = {};
  forgetReviewLinkReads();
  forgetImportTurns();
  forgetWalkthroughMayHaveChanged();
});

// The settings menu is shut as each test ends: an open menu listens for Escape on the document, and the next file's
// fresh modules have their own signal (starting shut), so nothing there could shut a menu the file before left open. In
// act, so the menu's effect removes its listener now rather than after the next file has started
afterEach(async () => {
  await act(() => {
    settingsMenuOpen.value = false;
  });
});
