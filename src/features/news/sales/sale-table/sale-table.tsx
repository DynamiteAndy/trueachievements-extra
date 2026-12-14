import { type DetachedRoot, mountDetached, PlacedParts, type PartsRoot } from '@ta-x-page';
import { Fragment, type VNode } from 'preact';

import { saleTables } from '../sale-tables';

export interface SaleTable {
  // What one feature shows in the table, whatever the others do: each has its own setting
  partsOf: (feature: string) => PartsRoot;
}

const createSaleTable = (): SaleTable => {
  const shown = new Map<string, VNode>();
  let root: DetachedRoot | null = null;

  const render = (): void => {
    if (shown.size === 0) {
      root?.unmount();
      root = null;
      return;
    }

    const vnode = (
      <>
        {[...shown].map(([feature, parts]) => (
          <Fragment key={feature}>{parts}</Fragment>
        ))}
      </>
    );
    if (root) {
      root.render(vnode);
    } else {
      root = mountDetached(vnode);
    }
  };

  return {
    partsOf: (feature) => ({
      show: (parts) => {
        if (parts.length > 0) {
          shown.set(feature, <PlacedParts parts={parts} />);
        } else {
          shown.delete(feature);
        }
        render();
      }
    })
  };
};

const controllers = new WeakMap<Element, SaleTable>();

// The controller of the sale table an element is in, or null outside one. A table has one for every feature that adds to
// it, with one root between them, made when the first asks for it. The table itself stays the site's, which sorts it
export const saleTableOf = (element: Element): SaleTable | null => {
  const table = element.closest(saleTables);
  if (!table) {
    return null;
  }

  const controller = controllers.get(table) ?? createSaleTable();
  controllers.set(table, controller);

  return controller;
};
