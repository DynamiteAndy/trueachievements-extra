import { fromNow } from '@ta-x-lib';
import { IndexedDbService } from '@ta-x-storage';

// Each walkthrough thread's walkthrough page (found in its first posts or typed into the ask panel), by thread id. An
// entry expires unless it is read or saved again, so threads not visited again don't keep it forever
export const ownerProgressUrls = new IndexedDbService<string>(
  'trueachievements-extra',
  'walkthrough-owner-progress-urls'
);

// The thread's remembered walkthrough page, or null. A store that can't be read just means looking the walkthrough up
// again
export const getOwnerProgressUrl = (threadId: string): Promise<string | null> =>
  ownerProgressUrls.get(threadId).catch(() => null);

// Saved each time the thread's walkthrough is shown, which keeps it from expiring. One that can't be saved is just
// looked up again
export const rememberOwnerProgressUrl = (threadId: string, url: string): Promise<void> =>
  ownerProgressUrls.set(threadId, url, fromNow({ value: 90, period: 'days' })).catch(() => undefined);
