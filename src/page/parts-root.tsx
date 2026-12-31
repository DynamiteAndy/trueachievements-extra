import { createPortal, Fragment, type VNode } from 'preact';

import { rootSlot } from './root-slot';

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
  const root = rootSlot();

  return {
    show: (parts) => root.show(parts.length > 0 ? <PlacedParts parts={parts} /> : null)
  };
};
