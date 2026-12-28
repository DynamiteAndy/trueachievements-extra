import sheet from '@ta-x-scss/index.scss';
import { mountInPage, setEveryToggle } from '@ta-x-test';
import { rootClass, SettingsStyles } from '@ta-x-ui';

import { settingsTabs } from '../../settings-tabs';

import { showEveryTab } from './settings-menu.spec-helpers';
import { SettingsMenu } from './SettingsMenu';

// The lines between the settings rows, as the site's gamer menu draws them (_settings.scss): one under every row, a
// toggle and the rows it shows (ToggleGroup) counting as one, none under a group's note (it belongs with the rows below
// it) and none under a tab's last row. Every panel, with every setting on (each toggle's rows shown) and every setting
// off, in both themes
describe('the settings menu lines', () => {
  const inToggleGroup = `.${SettingsStyles.toggleGroup} > *`;

  // A tab's rows in order: each group's header is a sibling of its rows' container
  const rowsOf = (tab: Element): Element[] =>
    [...tab.children].flatMap((part) => {
      if (part.matches('.ta-x-accordion')) {
        return [];
      }

      return part.matches('.ta-x-accordion-content') ? [...part.children] : [part];
    });

  // The settings tabs' panels (the menu's Changelog and Feature Documentation are tabs too)
  const settingsPanels = (): Element[] =>
    settingsTabs
      .map(({ id }) => document.querySelector(`.ta-x-settings-menu #ta-x-tabs-${id}`))
      .filter((tab) => tab !== null);

  // Each row that breaks the rule, by its tab, label and whether it has a line
  const misdrawn = (): string[] =>
    settingsPanels().flatMap((tab) => {
      const rows = rowsOf(tab);
      const expected = [
        ...rows.map((row, index) => ({
          row,
          line: index < rows.length - 1 && !row.classList.contains(SettingsStyles.settingsNote)
        })),
        ...[...tab.querySelectorAll(inToggleGroup)].map((row) => ({ row, line: false }))
      ];
      return expected.flatMap(({ row, line }) => {
        const drawn = parseFloat(getComputedStyle(row).borderBottomWidth) > 0;
        const name = row.querySelector('label')?.textContent.trim() ?? row.className;
        return drawn === line ? [] : [`${tab.id} | ${name} | ${drawn ? 'a line' : 'no line'}`];
      });
    });

  const openMenu = (theme: 'dark' | 'light'): HTMLElement => {
    const style = document.createElement('style');
    style.textContent = sheet;
    document.head.append(style);
    document.body.classList.add(rootClass);

    const page = document.createElement('div');
    page.className = 'page';
    page.dataset.theme = theme === 'dark' ? 'dark' : 'normal';
    document.body.append(page);
    const { container } = mountInPage(<SettingsMenu version="3.2.0" settingsTabs={settingsTabs} />);
    page.append(container);
    showEveryTab(container);
    return page;
  };

  // Each checkbox, dropdown and list, by its id
  const controls = (): Map<string, Element> =>
    new Map(
      settingsPanels()
        .flatMap((tab) => [...tab.querySelectorAll('input[type="checkbox"], select, ul')])
        .map((control) => [control.id, control])
    );

  test.each([
    { name: 'every setting on, dark', on: true, theme: 'dark' as const },
    { name: 'every setting on, light', on: true, theme: 'light' as const },
    { name: 'every setting off, dark', on: false, theme: 'dark' as const },
    { name: 'every setting off, light', on: false, theme: 'light' as const }
  ])(
    'should draw a line under every row but inside a toggle group and under a tab’s last, with $name',
    ({ on, theme }) => {
      setEveryToggle(on);
      openMenu(theme);

      expect(settingsPanels()).toHaveLength(settingsTabs.length);
      // Rows to check, not an empty menu passing
      expect(settingsPanels().flatMap(rowsOf).length).toBeGreaterThan(20);
      expect(misdrawn()).toEqual([]);
    }
  );

  // The lines above take a group's word for what belongs together, so a panel showing a row by hand would pass them
  test("should have every row that only shows while a toggle is on in that toggle's group, with no gap above it", () => {
    setEveryToggle(false);
    const off = openMenu('dark');
    const shownWhenOff = new Set(controls().keys());
    off.remove();

    setEveryToggle(true);
    openMenu('dark');
    const rows = [...controls()]
      .filter(([id]) => !shownWhenOff.has(id))
      .map(([id, control]) => ({ id, row: control.closest(inToggleGroup) }));

    // Toggles to check, not a menu with none
    expect(rows.length).toBeGreaterThan(10);
    expect(
      rows.filter(({ row }) => !row || parseFloat(getComputedStyle(row).paddingTop) > 0).map(({ id }) => id)
    ).toEqual([]);
  });
});
