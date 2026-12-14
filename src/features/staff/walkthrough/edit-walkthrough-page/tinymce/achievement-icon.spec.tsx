import { find, neverFinds, setHtml } from '@ta-x-test';

import { addAchievementIcon } from './achievement-icon';

describe('staff/walkthrough/edit-walkthrough-page/tinymce/achievement-icon', () => {
  // The site's Add Achievement button as its editor draws it: its icon element, with the picture as its background
  const icon = (): HTMLElement => find('[aria-label="Add Achievement"] .mce-ico');

  beforeEach(() => {
    setHtml('@ta-x-test-views/staff-edit-walkthrough-page/tinymce-add-achievement.html');
  });

  test("should draw our trophy in place of the site's picture, and leave the menu's arrow", async () => {
    expect(icon().style.backgroundImage).toContain('achievementicon.png');

    await addAchievementIcon();

    expect(icon().style.backgroundImage).toBe('');
    // Which icon it draws is Trophy's own row in the icons' spec
    expect([...icon().children].map((child) => child.tagName.toLowerCase())).toEqual(['svg']);
    expect(document.querySelector('[aria-label="Add Achievement"] .mce-caret')).not.toBeNull();
  });

  test('should not throw if the button never renders', async () => {
    neverFinds('.mce-btn[aria-label="Add Achievement"] .mce-ico');

    await expect(addAchievementIcon()).resolves.toBeUndefined();
  });
});
