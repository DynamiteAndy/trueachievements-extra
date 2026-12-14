import { waitForElement, waitForElementWhileParsing } from '@ta-x-page';
import { StaffRegex } from '@ta-x-site';
import { settings } from '@ta-x-storage';

import { walkthroughMarkup } from '../shared';

const { manageWalkthrough } = settings.staff.walkthrough;

export const autoSelectFirst = async (): Promise<void> => {
  if (!manageWalkthrough.autoSelectFirst.peek()) {
    return;
  }
  if (StaffRegex.Walkthroughs.Test.manageWalkthroughUrlWithWalkthroughId()) {
    return;
  }

  // The list's scrolling container, a div holding its table
  const walkthroughList = await waitForElement('#scrolllstWalkthroughID');
  if (!walkthroughList) {
    return;
  }

  // The site sends the selected row with the page, so the wait ends with the parse. A timed one would only start once a
  // background tab is looked at
  if ((await waitForElementWhileParsing(walkthroughMarkup.selectedWalkthroughRow)) === null) {
    walkthroughList.querySelector<HTMLAnchorElement>('table tr a')?.click();
  }
};
