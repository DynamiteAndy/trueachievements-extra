import { callAll } from '../../src/lib';

// The tabs an import opens in a story (GM_openInTab), in place of the guide site's own: a captured page hands its
// content over after a moment, as our script there does, and a page `handOverFor` gives nothing for never answers (as
// when the site wants a bot check). The put-back closes every tab still open (as the user would) before it hands
// anything over, and puts GM_openInTab back
export const fakeImportTabs = (handOverFor: (url: string) => (() => void) | 'closes' | undefined): (() => void) => {
  const closes: (() => void)[] = [];

  const open = (url: string): Tampermonkey.OpenTabObject => {
    const tab: Tampermonkey.OpenTabObject = { closed: false, close: () => (tab.closed = true) };
    const handOver = handOverFor(url);
    const close = (): void => {
      tab.closed = true;
      tab.onclose?.();
    };
    const timer = handOver ? setTimeout(handOver === 'closes' ? close : handOver, 1500) : undefined;

    closes.push(() => {
      clearTimeout(timer);
      if (!tab.closed) {
        close();
      }
    });

    return tab;
  };

  const openInTab = GM_openInTab;
  Object.assign(globalThis, { GM_openInTab: open });

  return () => callAll([() => callAll(closes), () => Object.assign(globalThis, { GM_openInTab: openInTab })]);
};

// The page's address while the story's clicks and form submits are handled, for a feature that reads something from it
// (the Reviews tab reads the game's name from its address). Storybook's own address is put back straight after each, so
// a reload or Storybook's navigation still finds the story
export const addressWhileHandling = (address: string): (() => void) => {
  const storybookAddress = window.location.href;
  const handle = (): void => {
    window.history.replaceState(window.history.state, '', address);
    setTimeout(() => window.history.replaceState(window.history.state, '', storybookAddress));
  };
  const types = ['click', 'submit'];

  types.forEach((type) => document.addEventListener(type, handle, true));

  return () => types.forEach((type) => document.removeEventListener(type, handle, true));
};
