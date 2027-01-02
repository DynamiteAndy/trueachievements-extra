import { mount } from '@ta-x-page';

import { postbackId, walkthroughMarkup } from '../shared';

import { PageDeleteLink } from './PageDeleteLink';
import { PageOrderCell } from './PageOrderCell';

// While a page is open the site sends the Pages rows without their order dropdown and with an empty delete cell. Puts
// both back, as the rows have them with no page open, on an In progress walkthrough only: a published one's rows have
// neither even with no page open, and Ready for review and Ready for publish haven't been seen. Returns the undo
export const addPageRowControls = (): (() => void) => {
  if (document.querySelector<HTMLInputElement>(walkthroughMarkup.status)?.value.trim() !== 'In progress') {
    return () => undefined;
  }

  const cells = [
    ...document.querySelectorAll<HTMLTableCellElement>(`${walkthroughMarkup.pagesTable} td.dlop.plain:empty`)
  ];
  const undos = cells.flatMap((cell) => {
    const row = cell.closest('tr');
    const pageId = postbackId(row?.querySelector<HTMLAnchorElement>('a[href*="lstWalkthroughPagesE"]'));
    const order = Number(row?.querySelector('.c1')?.textContent.trim());
    if (!row || !pageId || !Number.isInteger(order) || order < 1) {
      return [];
    }

    const siteClass = cell.className;
    cell.classList.remove('plain');
    const orderCell = mount(
      <PageOrderCell
        pageId={pageId}
        order={order}
        pages={document.querySelectorAll(`${walkthroughMarkup.pagesTable} tr`).length}
      />,
      row,
      cell
    );
    const link = mount(<PageDeleteLink pageId={pageId} />, cell);

    return [
      () => {
        link.unmount();
        orderCell.unmount();
        cell.className = siteClass;
      }
    ];
  });

  return () => undos.forEach((undo) => undo());
};
