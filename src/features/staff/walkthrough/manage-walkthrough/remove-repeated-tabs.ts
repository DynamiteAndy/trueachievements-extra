import { waitForElementWhileParsing, whenParsed } from '@ta-x-page';

const keepFirstCopies = (list: Element): void => {
  const labels = new Set<string>();
  // A static list, as removing tabs from the live children would skip the next one
  for (const tab of list.querySelectorAll(':scope > li')) {
    const label = tab.textContent.trim();
    if (labels.has(label)) {
      tab.remove();
    } else {
      labels.add(label);
    }
  }
};

// With a walkthrough open the site sends its tabs twice in one list: keeps each tab's first copy, whichever is selected
export const removeRepeatedTabs = async (): Promise<void> => {
  const list = await waitForElementWhileParsing('#divTabs ul');
  if (!list) {
    return;
  }

  keepFirstCopies(list);
  // The list can be found before the parser has added its second copy, so it's gone through again once parsed
  void whenParsed().then(() => keepFirstCopies(list));
};
