import { createPortal, Fragment, type VNode } from 'preact';

import { type DetachedRoot, mountDetached } from './mount-detached';

export interface PlacedPart {
  key: string | number;
  part: VNode;
  // From portalPlace, kept with the part: a new one is another place to Preact
  place: Element;
}

export interface PartsRoot {
  // Shows these in place of the last ones. A part given again as it was isn't rendered again
  show: (parts: PlacedPart[]) => void;
}

export const PlacedParts = ({ parts }: { parts: PlacedPart[] }) => (
  <>
    {parts.map(({ key, part, place }) => (
      <Fragment key={key}>{createPortal(part, place)}</Fragment>
    ))}
  </>
);

// One root for a part in each row of a long list, each portalled into its row: Preact DevTools reads every root, so one
// for each of a sale article's two thousand rows took the page many seconds. It has a root only while it shows something
export const partsRoot = (): PartsRoot => {
  let root: DetachedRoot | null = null;

  return {
    show: (parts) => {
      if (parts.length === 0) {
        root?.unmount();
        root = null;
        return;
      }

      const vnode = <PlacedParts parts={parts} />;
      if (root) {
        root.render(vnode);
      } else {
        root = mountDetached(vnode);
      }
    }
  };
};
