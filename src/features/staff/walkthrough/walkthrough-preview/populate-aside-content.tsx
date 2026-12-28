import { mount, waitForElement } from '@ta-x-page';
import { applyLive, settings } from '@ta-x-storage';

import { asideSelector, mainSelector, widenMain } from './hide-aside';
import { PreviewAside } from './PreviewAside';

const fillSetting = settings.staff.walkthrough.walkthroughPreview.populateAsideContent;

// Fills the side column, or hides it, as "Fill In Side Column" says, following it as it changes. Resolves with what puts
// the side column back as the site had it
export const populateAsideContent = async (): Promise<() => void> => {
  // The side column comes after the whole of main: with the setting off, main is widened as soon as it's there, or a long
  // walkthrough is drawn narrow first
  const narrow = !fillSetting.peek() && (await waitForElement(mainSelector)) ? widenMain() : () => undefined;

  const aside = await waitForElement(asideSelector);
  if (!aside) {
    return narrow;
  }

  // PreviewAside widens it itself as it mounts, and only takes off the classes it added
  narrow();
  const root = mount(<PreviewAside />, aside);
  const unregister = applyLive(fillSetting);

  return () => {
    unregister();
    root.unmount();
  };
};
