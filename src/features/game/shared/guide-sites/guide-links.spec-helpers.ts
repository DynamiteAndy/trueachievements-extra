import { AskLoaderStyles, EditableHeaderStyles } from '@ta-x-ui';

import styles from './styles';

// A guide site's link row's links: its Import (in the row's status, read out as it changes) and its Remove; and the
// header's + or pencil
export const guideLinkSelectors = {
  row: `.${styles.guideLinksList} > li`,
  importLink: 'li > span > a[href="#"]',
  removeLink: 'a[title="Remove"]',
  addLink: `.${EditableHeaderStyles.editableHeader} > a`,
  // What an import says above the list, beside its loader, while a page is being read
  importing: `.${styles.guideLinks} > .${styles.guideLinksStatus} > .${AskLoaderStyles.articleLoader}`
} as const;

// What the list says once an import has been running a while, or null while it doesn't (in `root`, the page by
// default)
export const slowImportText = (root: ParentNode = document): string | null => {
  const text = root.querySelector(`${guideLinkSelectors.importing} > p`)?.textContent ?? null;
  return text?.startsWith('This is taking a while') ? text : null;
};

// The address an import opens a page at, whenever that was
export const importTabFor = (url: string): string =>
  expect.stringMatching(
    new RegExp(`^${url.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`)}#ta-x-import=\\d+$`)
  ) as string;
