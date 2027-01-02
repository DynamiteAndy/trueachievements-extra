import { siteHandled, triggerEvent, waitForElement, whenParsed } from '@ta-x-page';
import { StaffRegex } from '@ta-x-site';
import { settings } from '@ta-x-storage';

const { manageWalkthrough } = settings.staff.walkthrough;

// Whether it set the status, which posts the page back (site-quirks.md), so the page is on its way out. When the site's
// own handler fails nothing is posted, so the filter goes back to what the list shows
export const changeToDefaultStatus = async (): Promise<boolean> => {
  if (!manageWalkthrough.defaultStatus.peek()) {
    return false;
  }
  if (StaffRegex.Walkthroughs.Test.manageWalkthroughUrlWithWalkthroughId()) {
    return false;
  }

  // The option the site has selected can arrive after the filter itself
  await whenParsed();
  const status = await waitForElement<HTMLSelectElement>('#ddlStatusFilter');
  if (!status) {
    return false;
  }

  if (status.querySelector('[selected]') === null && status.value !== manageWalkthrough.defaultStatusValue.peek()) {
    const shown = status.value;
    status.value = manageWalkthrough.defaultStatusValue.peek();
    if (siteHandled(() => triggerEvent(status, 'change'))) {
      return true;
    }

    status.value = shown;
  }

  return false;
};
