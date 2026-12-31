import type { VNode } from 'preact';

import { type DetachedRoot, mountDetached } from './mount-detached';

export interface RootSlot {
  // Shows this in place of the last one, or nothing
  show: (vnode: VNode | null) => void;
}

// A detached root that's there only while it shows something: made for the first content, unmounted when it's given none
export const rootSlot = (): RootSlot => {
  let root: DetachedRoot | null = null;

  return {
    show: (vnode) => {
      if (!vnode) {
        root?.unmount();
        root = null;
      } else if (root) {
        root.render(vnode);
      } else {
        root = mountDetached(vnode);
      }
    }
  };
};
