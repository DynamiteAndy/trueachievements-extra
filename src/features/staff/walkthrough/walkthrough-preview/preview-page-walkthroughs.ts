import { fromNow } from '@ta-x-lib';
import { IndexedDbService } from '@ta-x-storage';

// Which walkthrough each page belongs to, by page id, remembered from the walkthrough's preview so its page previews
// find it without asking. An entry expires a while after it was last read or saved, so pages not previewed again
// don't keep it forever
export const previewPageWalkthroughs = new IndexedDbService<string>(
  'trueachievements-extra',
  'walkthrough-preview-page-walkthroughs'
);

// The walkthrough a page belongs to, or null. A store that can't be read just means asking for the walkthrough
export const getPageWalkthrough = (pageId: string): Promise<string | null> =>
  previewPageWalkthroughs.get(pageId).catch(() => null);

// Remembers which walkthrough each of its pages belongs to; saved each time the walkthrough is shown, which keeps them
// longer. Pages that can't be saved just mean asking again
export const rememberPages = async (walkthroughId: string, pageIds: string[]): Promise<void> => {
  const until = fromNow({ value: 90, period: 'days' });
  await Promise.all(
    pageIds.map((pageId) => previewPageWalkthroughs.set(pageId, walkthroughId, until).catch(() => undefined))
  );
};
