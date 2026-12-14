import { find, setHtml, stillParsing, tick } from '@ta-x-test';

import { removeRepeatedTabs } from './remove-repeated-tabs';

describe('staff/walkthrough/manage-walkthrough/remove-repeated-tabs', () => {
  const tabs = (): string[] =>
    [...document.querySelectorAll('#divTabs li')].map((tab) => `${tab.className}: ${tab.textContent.trim()}`);

  const firstSet = [
    'tab_blue selected: Manage',
    'tab_purple f: Stats',
    'tab_pink: Staff Forum',
    'tab_orange: Public Forum'
  ];

  test('should keep only the first copy of each tab the site sends twice', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/tabs-doubled.html');

    await removeRepeatedTabs();

    expect(tabs()).toEqual(firstSet);
  });

  test('should keep the first copies when the selected tab is not the first', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/tabs-doubled.html');
    // The selected tab moved to Stats in both copies, so a rule keyed on the selected tab would keep the second Manage
    for (const tab of document.querySelectorAll('#divTabs li')) {
      tab.classList.toggle('selected', tab.textContent.trim() === 'Stats');
    }

    await removeRepeatedTabs();

    expect(tabs()).toEqual([
      'tab_blue: Manage',
      'tab_purple f selected: Stats',
      'tab_pink: Staff Forum',
      'tab_orange: Public Forum'
    ]);
  });

  test('should remove a second copy the parser adds after the tab bar is found', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/tabs-doubled.html');
    const list = find('#divTabs ul');
    const secondCopy = [...list.querySelectorAll(':scope > li')].slice(4);
    for (const tab of secondCopy) {
      tab.remove();
    }
    const finishParsing = stillParsing();

    await removeRepeatedTabs();
    list.append(...secondCopy);
    finishParsing();
    await tick();

    expect(tabs()).toEqual(firstSet);
  });

  test('should leave tabs that are not repeated', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/tabs-doubled.html');
    await removeRepeatedTabs();

    await removeRepeatedTabs();

    expect(tabs()).toEqual(firstSet);
  });

  test('should do nothing, without throwing, when there is no tab bar', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/tabs-doubled.html');
    find('#divTabs').remove();

    await expect(removeRepeatedTabs()).resolves.toBeUndefined();
  });
});
