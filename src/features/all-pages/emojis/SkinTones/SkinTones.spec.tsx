import { settingsList } from '@ta-x-storage';
import { accessibilityViolations, changeSetting, find, mountInPage } from '@ta-x-test';

import { SkinTones } from './SkinTones';

describe('all-pages/emojis/SkinTones', () => {
  const boxes = (row: HTMLElement): HTMLInputElement[] => [
    ...row.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
  ];

  test('should show a thumb over a named box for each tone, yellow alone ticked to start with', () => {
    const { container } = mountInPage(<SkinTones />);

    expect(
      boxes(container).map((box) => [box.closest('label')?.textContent, box.getAttribute('aria-label'), box.checked])
    ).toEqual([
      ['👍', 'Yellow', true],
      ['👍🏻', 'Light skin tone', false],
      ['👍🏼', 'Medium-light skin tone', false],
      ['👍🏽', 'Medium skin tone', false],
      ['👍🏾', 'Medium-dark skin tone', false],
      ['👍🏿', 'Dark skin tone', false]
    ]);
  });

  test("should save each box to its own tone's setting, leaving the others", () => {
    const { container } = mountInPage(<SkinTones />);
    boxes(container).forEach((box) => changeSetting(box, true));
    changeSetting(find('input[aria-label="Medium skin tone"]', container), false);

    expect(
      settingsList()
        .filter(({ path }) => path.startsWith('allPages.emojiSkinTones.'))
        .map(({ path, setting }) => [path.split('.').at(-1), setting.value])
    ).toEqual([
      ['yellow', true],
      ['light', true],
      ['mediumLight', true],
      ['medium', false],
      ['mediumDark', true],
      ['dark', true]
    ]);
  });

  test('should pass the accessibility checks', async () => {
    const { container } = mountInPage(<SkinTones />);

    expect(await accessibilityViolations(container)).toEqual([]);
  });
});
