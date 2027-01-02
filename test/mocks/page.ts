import { toastMessage } from '@ta-x-ui';
import { act } from 'preact/test-utils';

import { closeHeaderPanels } from '../../src/features/all-pages/shared/header-panel/header-panel-open';
import { reloadCart } from '../../src/features/all-pages/shopping-cart/cart';
import { forgetRequests } from '../../src/features/all-pages/shopping-cart/lookup-queue';
import { pickedGuides } from '../../src/features/game/extra-guides/picked-guides';
import { copiedReviewCounts } from '../../src/features/game/extra-reviews/copied-review-counts';
import { forgetReviewLinkReads } from '../../src/features/game/extra-reviews/review-site-links';
import { forgetImportTurns } from '../../src/features/game/shared/guide-sites/link-imports';
import { forgetWalkthroughMayHaveChanged } from '../../src/features/staff/walkthrough/shared/postback-command';
import { clearPageAttributes, defaultUrl } from '../support/blank-page';

// Each test starts on an empty page (setHtml loads a fixture into it), its <head> too (a stylesheet left there would style every later spec's page), at happy-dom's own address, with nothing marked on <html> or <body>, with no toast message waiting, no guide picked for an achievement, no copied reviews counted or review links read for the Reviews tab, no import waiting its turn, no answer kept on whether a walkthrough may have changed, and an empty shopping cart that has asked the site nothing: page-wide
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
  reloadCart();
  forgetRequests();
});

// Our header panels (the settings menu, the shopping cart) are shut as each test ends: an open one listens for Escape on
// the document, and the next file's fresh modules have their own signals (starting shut), so nothing there could shut a
// panel the file before left open. In act, so the panel's effect removes its listener now rather than after the next
// file has started
afterEach(async () => {
  await act(() => {
    closeHeaderPanels();
  });
});
