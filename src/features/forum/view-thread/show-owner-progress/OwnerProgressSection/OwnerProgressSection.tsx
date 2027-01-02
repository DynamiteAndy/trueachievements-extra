import { blockedFetch } from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import { showToast } from '@ta-x-ui';
import { useEffect, useState } from 'preact/hooks';

import type { AskLoaderState } from '@ta-x-ui';

import { type Found, findThreadsOwnerProgress, getOwnerProgress, resolveWalkthroughUrl } from '../find-owner-progress';
import { ShowOwnerProgress } from '../ShowOwnerProgress';

// What a typed link leads to: null for one that isn't a walkthrough's, leads to another site or to an unpublished
// walkthrough. Rejects when the page doesn't load, or the link is one `new URL` can't read even against the page
const findTyped = async (value: string): Promise<Found | null> => {
  const url = await resolveWalkthroughUrl(value);
  const ownerProgress = url && (await getOwnerProgress(url));

  return ownerProgress ? { url, ownerProgress } : null;
};

// The section, owning its status and what it found. Dev builds switch its status with Preact DevTools (its useState)
export const OwnerProgressSection = () => {
  // While changing, what was shown before stays, for Cancel to go back to
  const [current, setCurrent] = useState<{ status: AskLoaderState; found?: Found; changing?: boolean }>({
    status: 'loading'
  });
  const show = (found: Found | null): void =>
    setCurrent((previous) =>
      found
        ? { status: 'loaded', found }
        : // A changed link that doesn't lead to one keeps asking, still with Cancel back to the one shown
          { status: 'ask', found: previous.changing ? previous.found : undefined, changing: previous.changing }
    );
  const change = (): void => setCurrent((previous) => ({ ...previous, status: 'ask', changing: true }));
  const cancel = (): void => setCurrent((previous) => ({ status: 'loaded', found: previous.found }));

  // Looks the thread's walkthrough up when it opens; if its page doesn't load (e.g. a dead link's 404), it asks for the
  // link rather than loading for good
  useEffect(() => {
    findThreadsOwnerProgress()
      .then(show)
      .catch((error: unknown) => {
        logger.warn('show-owner-progress', "the thread's walkthrough couldn't be read", error);
        show(null);
      });
  }, []);

  // A link typed into the ask panel: its AskLoader shows the loader meanwhile, then the walkthrough, or the panel again
  // where there's none. Resolves whether it was found, which clears the field (empty when the pencil opens it again); one
  // that wasn't stays, to fix
  const save = async (value: string): Promise<boolean> => {
    if (value === '') {
      return false;
    }

    const blockedBefore = blockedFetch.peek();
    const found = await findTyped(value).catch(() => null);
    if (found) {
      show(found);
      return true;
    }

    // The panel is as it was, so without this nothing says why. A page Cloudflare's check blocked has a toast of its own
    if (blockedFetch.peek() === blockedBefore) {
      showToast({ text: 'No published walkthrough was found at that link', type: 'warning' });
    }
    return false;
  };

  return (
    <ShowOwnerProgress
      status={current.status}
      ownerProgress={current.found?.ownerProgress}
      url={current.found?.url}
      onSave={save}
      onChange={change}
      onCancel={current.changing ? cancel : undefined}
    />
  );
};
