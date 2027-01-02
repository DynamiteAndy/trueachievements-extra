import { logger } from '@ta-x-lib';
import { settings } from '@ta-x-storage';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';

import type { AskLoaderState } from '@ta-x-ui';

import { findPreviewsWalkthrough, type Found, getAsideContent } from '../aside-content';
import { hideAside } from '../hide-aside';
import { type WalkthroughPreview, WalkthroughPreviewAside } from '../WalkthroughPreviewAside';

// Takes the side column off the page while it's shown. A layout effect, so it's never drawn first
const HiddenAside = () => {
  useLayoutEffect(hideAside, []);

  return null;
};

// The filled aside, owning its status and the walkthrough it found. Dev builds switch its status with Preact DevTools
// (its useState)
export const FilledAside = () => {
  const [current, setCurrent] = useState<{
    status: AskLoaderState;
    walkthrough?: WalkthroughPreview;
    // Asking again after an id typed in wasn't found
    notFound?: boolean;
  }>({
    status: 'loading'
  });
  const [removed, setRemoved] = useState(false);

  const show = (found: Found): void => {
    if (found === 'remove') {
      setRemoved(true);
      return;
    }

    setCurrent(found ? { status: 'loaded', walkthrough: found } : { status: 'ask' });
  };

  // Looks the walkthrough up when the preview opens; if its pages don't load (e.g. the site erred), it asks for the
  // walkthrough rather than loading for good
  useEffect(() => {
    findPreviewsWalkthrough()
      .then(show)
      .catch((error: unknown) => {
        logger.warn('walkthrough-preview', "the side column's walkthrough couldn't be read", error);
        show(null);
      });
  }, []);

  // A walkthrough id typed into the ask panel: its AskLoader shows the loader meanwhile. One that isn't a whole number,
  // or a walkthrough that isn't found, can't be shown or doesn't load, asks again saying so, so another can be tried:
  // the side column stays, as the id was the gamer's own
  const save = async (typed: string): Promise<void> => {
    const walkthroughId = typed.trim();
    if (walkthroughId === '') {
      return;
    }

    const notFound = (): void => setCurrent({ status: 'ask', notFound: true });

    if (!/^\d+$/.test(walkthroughId)) {
      notFound();
      return;
    }

    try {
      const found = await getAsideContent(walkthroughId);

      if (found === 'remove' || found === null) {
        notFound();
      } else {
        show(found);
      }
    } catch (error) {
      logger.warn('walkthrough-preview', `walkthrough ${walkthroughId} couldn't be read`, error);
      notFound();
    }
  };

  return removed ? <HiddenAside /> : <WalkthroughPreviewAside {...current} onSave={save} />;
};

// The preview's side column: filled while "Fill In Side Column" is on, hidden while it's off. Turned on again, it looks
// the walkthrough up afresh (from its cached copies)
export const PreviewAside = () =>
  settings.staff.walkthrough.walkthroughPreview.populateAsideContent.value ? <FilledAside /> : <HiddenAside />;
