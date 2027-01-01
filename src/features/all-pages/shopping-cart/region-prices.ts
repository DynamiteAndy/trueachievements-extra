import { mutationObserver } from '@ta-x-page';

import { regionPrice } from './buy-rows';
import { hasChosenRegion } from './product-fields';

// Resolves once an article shows the chosen region's prices, which the site's script does some time after the page is
// parsed: read before then, every price would be read twice. At once on a page without them, and for someone with no
// region saved, whose prices the site may never switch. The page's load ends the wait if the site hasn't switched them
// by then, and so does `signal`
export const regionPricesShown = (signal: AbortSignal): Promise<void> => {
  const price = document.querySelector(regionPrice);

  if (
    !price ||
    price.hasAttribute('style') ||
    !hasChosenRegion() ||
    document.readyState === 'complete' ||
    signal.aborted
  ) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const finish = (): void => {
      stopWatching();
      window.removeEventListener('load', finish);
      signal.removeEventListener('abort', finish);
      resolve();
    };
    const stopWatching = mutationObserver.onAttributeChange(price, ['style'], finish);
    window.addEventListener('load', finish);
    signal.addEventListener('abort', finish);
  });
};
