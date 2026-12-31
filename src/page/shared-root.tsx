import { Fragment, type VNode } from 'preact';

import { PlacedParts, type PartsRoot } from './parts-root';
import { rootSlot, type RootSlot } from './root-slot';

export interface SharedRoot {
  // What one feature shows, whatever the others do: each has its own setting
  slotOf: (feature: string) => RootSlot;
  // The same, for a feature that adds parts to the site's own elements
  partsOf: (feature: string) => PartsRoot;
}

const createSharedRoot = (): SharedRoot => {
  const shown = new Map<string, VNode>();
  const root = rootSlot();

  const render = (): void =>
    root.show(
      shown.size === 0 ? null : (
        <>
          {[...shown].map(([feature, content]) => (
            <Fragment key={feature}>{content}</Fragment>
          ))}
        </>
      )
    );

  const slotOf = (feature: string): RootSlot => ({
    show: (vnode) => {
      if (vnode) {
        shown.set(feature, vnode);
      } else {
        shown.delete(feature);
      }
      render();
    }
  });

  return {
    slotOf,
    partsOf: (feature) => ({
      show: (parts) => slotOf(feature).show(parts.length > 0 ? <PlacedParts parts={parts} /> : null)
    })
  };
};

const sharedRoots = new WeakMap<Element, SharedRoot>();

// The root every feature that adds to one of the site's elements shares (a sale table, an achievement group's header),
// made when the first asks for it. It's mounted only while a feature shows something, and the element stays the site's
export const sharedRootOf = (owner: Element): SharedRoot => {
  const sharedRoot = sharedRoots.get(owner) ?? createSharedRoot();
  sharedRoots.set(owner, sharedRoot);

  return sharedRoot;
};
