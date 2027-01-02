import { callAll, yieldToPage } from '@ta-x-lib';
import { addClasses, portalPlace } from '@ta-x-page';
import { CollapseButton, AccordionStyles, wrapInAccordionContent } from '@ta-x-ui';

import {
  achievementGroupOf,
  dlcGroupHeader,
  getBaseGroupHeader,
  getDlcGroupHeaders,
  groupTitle
} from './achievement-groups';
import styles from './styles';

// Shows the group's collapse button first in the site's group header, controlling the group's wrapper
const showCollapseButton = (header: HTMLElement, content: HTMLElement): (() => void) => {
  const options = header.querySelector('.options');
  if (!options) {
    return () => undefined;
  }

  const parts = achievementGroupOf(header).partsOf('collapsible-groups');
  parts.show([
    {
      key: 'button',
      part: <CollapseButton class={styles.collapseIcon} content={content} name={groupTitle(header)} />,
      place: portalPlace(options, options.firstChild)
    }
  ]);

  return () => parts.show([]);
};

// Started once the list is parsed (the achievements and DLC entry points), in a task of its own, as it moves every row:
// all the groups in one go, as the browser restyles the whole list after each task that moves some. Applied live
// (whileSetting): `aborted` says it was turned off meanwhile. The function returned gives the site's rows back where they were, and takes our buttons and wrappers away
export const applyCollapsibleGroups = async (aborted?: AbortSignal): Promise<(() => void) | undefined> => {
  await yieldToPage();

  const body = document.querySelector('main');

  if (!body || aborted?.aborted) {
    return undefined;
  }

  // The site serves `main` with no class: taken off again, it gets no empty class="" back
  const giveClassBack = addClasses(body, styles.collapsibleGroups);

  const baseHeader = getBaseGroupHeader(body);
  const headers = [...(baseHeader ? [baseHeader] : []), ...getDlcGroupHeaders(body)];
  const cleanups: (() => void)[] = [];

  for (const achievementGroup of headers) {
    const parent = achievementGroup.parentNode;
    if (!parent) {
      continue;
    }

    // The group's rows, with the whitespace between them, up to the next group or the list's end
    const rows: Node[] = [];
    const firstRow = achievementGroup.nextElementSibling;
    let current: Node | null = firstRow;

    while (
      current &&
      !(
        current instanceof Element &&
        (current.matches(`${dlcGroupHeader}, .${AccordionStyles.accordionContent}`) || current.tagName === 'SECTION')
      )
    ) {
      rows.push(current);
      current = current.nextSibling;
    }

    const { content, unwrap } = wrapInAccordionContent(parent, firstRow, rows);
    const takeButtonAway = showCollapseButton(achievementGroup, content);

    cleanups.push(() => {
      takeButtonAway();
      unwrap();
    });
  }

  return () => {
    callAll(cleanups);
    giveClassBack();
  };
};
