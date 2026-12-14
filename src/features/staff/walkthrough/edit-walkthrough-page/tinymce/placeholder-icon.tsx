import { mount, waitForElement } from '@ta-x-page';

import type { VNode } from 'preact';

// TinyMCE draws a button of ours with its placeholder icon: once the button (`selector`) is there, ours replaces it. In
// one of the site's buttons it replaces the site's picture, which TinyMCE sets as the background
export const replacePlaceholderIcon = async (selector: string, icon: VNode): Promise<void> => {
  const button = await waitForElement<HTMLElement>(selector);

  if (!button) {
    return;
  }

  button.replaceChildren();
  button.style.removeProperty('background-image');
  mount(icon, button);
};
