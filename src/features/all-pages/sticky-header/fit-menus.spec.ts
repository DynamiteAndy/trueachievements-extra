import { isAppliedLive, settings } from '@ta-x-storage';
import { changeSettingLive, find, required, setHtml, setSettings } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { narrowestColumn } from './fit-menus';
import { run } from './sticky-header.spec-helpers';
import styles from './styles';

describe('sticky-header/fit-menus', () => {
  const { fitMenus } = settings.allPages.stickyHeader;
  const { fitMenu, fitMenuColumns, fitMenuGroup, fitMenuScrolls, variables } = styles;
  // The menu's top in the window, under its item
  const MENU_TOP = 36;
  const item = (): HTMLElement => find('.nav-primary .items > li');
  let menuHeight: number;
  let windowHeight: number;
  let windowWidth: number;

  // The pointer entering the item, which shows its menu
  const openMenu = (): void => {
    item().dispatchEvent(new PointerEvent('pointerenter'));
  };
  const columns = (): number => Number(item().style.getPropertyValue(variables.menuColumns) || 1);
  // Untouched: the site's item has no attributes of its own
  const untouched = (): boolean => item().attributes.length === 0;

  beforeEach(() => {
    setHtml('@ta-x-test-views/home-page/signed-in-header.html');
    setSettings({ 'allPages.stickyHeader.enabled': true, 'allPages.stickyHeader.fitMenus': true });
    menuHeight = 1000;
    windowHeight = 600;
    windowWidth = 1280;
    vi.spyOn(window, 'innerHeight', 'get').mockImplementation(() => windowHeight);
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockImplementation(() => windowWidth);
    // happy-dom has no layout: the menu's groups shared evenly between its columns
    vi.spyOn(find(':scope > div', item()), 'getBoundingClientRect').mockImplementation(
      () => ({ top: MENU_TOP, bottom: MENU_TOP + Math.ceil(menuHeight / columns()) }) as DOMRect
    );
  });

  test('should leave a menu that fits the window as the site has it', async () => {
    menuHeight = windowHeight - MENU_TOP;
    await run();

    openMenu();

    expect(untouched()).toBe(true);
  });

  test.each([
    [1000, 2],
    [1500, 3]
  ])('should give a menu %ipx tall in a short window just enough columns to fit, %i', async (height, expected) => {
    menuHeight = height;
    await run();

    openMenu();

    expect(item()).toHaveExactClasses([fitMenu]);
    expect(columns()).toBe(expected);
  });

  test('should give it three columns at most, then scroll inside', async () => {
    menuHeight = 1700;
    await run();

    openMenu();

    expect(columns()).toBe(3);
    expect(item()).toHaveExactClasses([fitMenu, fitMenuScrolls]);
  });

  test("should give the stylesheet the columns' width and gap with their count, and each group its longest link", async () => {
    linksMeasure(100);
    await run();

    openMenu();

    // Two links of 100px side by side, with the 8px gap
    expect(
      [variables.menuColumnWidth, variables.menuColumnGap].map((name) => item().style.getPropertyValue(name))
    ).toEqual(['208px', '0.5rem']);
    expect(
      [...item().querySelectorAll<HTMLElement>(`.${fitMenuGroup}`)].map((group) =>
        group.style.getPropertyValue(variables.groupLinkWidth)
      )
    ).toEqual(['100px', '100px', '100px']);
  });

  test('should leave the menu as the site has it below its desktop layout, where it has its own mobile menu', async () => {
    // happy-dom matches media queries against its own window, which a spec can't narrow: reported narrower than the
    // site's desktop breakpoint
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: query !== '(min-width: 768px)',
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined
        }) as unknown as MediaQueryList
    );
    await run();

    openMenu();

    expect(untouched()).toBe(true);
  });

  // Each link's width on one line, as measured when the menu opens (happy-dom lays nothing out). Anything else
  // measures empty, as happy-dom has it (the menu's own spy, on the element, comes first)
  const linksMeasure = (width: number): void => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.matches(`.${fitMenuGroup} > div > a`) ? ({ width } as DOMRect) : new DOMRect();
    });
  };

  // happy-dom's root font size is 16px, so the gap between columns is 8px; its menu has no padding
  const columnWidth = (): number => parseFloat(item().style.getPropertyValue(variables.menuColumnWidth));

  test('should make its columns only as wide as its longest links need, so more fit across the window', async () => {
    menuHeight = 1500;
    windowWidth = 900;
    linksMeasure(120);
    await run();

    openMenu();

    // Two are too tall; three fit across at two 120px links and the gap
    expect(columns()).toBe(3);
    expect(columnWidth()).toBe(2 * 120 + 8);
    expect(item()).toHaveExactClasses([fitMenu]);
  });

  test('should scroll a menu too tall even in three columns, as tall as the window leaves, and stop once it fits', async () => {
    menuHeight = 3000;
    windowWidth = 900;
    // Its scrollbar, once it scrolls: the menu 10px wider than its contents
    const menu = find(':scope > div', item());
    Object.defineProperty(menu, 'offsetWidth', { configurable: true, get: () => 310 });
    Object.defineProperty(menu, 'clientWidth', { configurable: true, get: () => 300 });
    await run();

    openMenu();
    expect(columns()).toBe(3);
    expect(item()).toHaveExactClasses([fitMenu, fitMenuScrolls]);
    expect(item().style.getPropertyValue(variables.menuMaxHeight)).toBe(`${windowHeight - MENU_TOP}px`);
    // Widened by it, so the columns keep their width
    expect(item().style.getPropertyValue(variables.menuScrollbar)).toBe('10px');

    // Tall enough for the site's own single column
    windowHeight = 4000;
    openMenu();
    expect(untouched()).toBe(true);
  });

  test('should narrow its columns no further than its longest links need, scrolling instead', async () => {
    menuHeight = 1500;
    windowWidth = 900;
    // Two of these links side by side need 298px: three columns across 900px would be 294px
    linksMeasure(145);
    await run();

    openMenu();

    expect(columns()).toBe(2);
    expect(item()).toHaveExactClasses([fitMenu, fitMenuScrolls]);
  });

  test("should leave the site's own menu when not even two columns fit across", async () => {
    windowWidth = 600;
    // Two of these links side by side need 298px: two columns across 600px would be 296px
    linksMeasure(145);
    await run();

    openMenu();

    expect(untouched()).toBe(true);
  });

  test('should put the menu back as the pointer leaves its item, so no box of ours is left in it', async () => {
    const menu = find(':scope > div', item());
    const nodes = [...menu.childNodes];
    await run();
    openMenu();
    expect(columns()).toBe(2);

    item().dispatchEvent(new PointerEvent('pointerleave'));

    expect(untouched()).toBe(true);
    expect([...menu.childNodes]).toEqual(nodes);
  });

  test('should leave a menu fitted as a finger lifts from a tap, which keeps the menu open', async () => {
    await run();
    openMenu();

    item().dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'touch' }));

    expect(columns()).toBe(2);
  });

  test("should put every menu back as the window drops below the site's desktop layout", async () => {
    // The desktop query's listener, to say the layout has changed (happy-dom's window can't be narrowed from a spec)
    let onLayoutChange: ((event: { matches: boolean }) => void) | undefined;
    const removeEventListener = vi.fn();
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: true,
          media: query,
          addEventListener: (_type: string, listener: (event: { matches: boolean }) => void) => {
            onLayoutChange = listener;
          },
          removeEventListener
        }) as unknown as MediaQueryList
    );
    const unmount = await run();
    openMenu();
    expect(columns()).toBe(2);

    required(onLayoutChange)({ matches: false });

    expect(untouched()).toBe(true);
    // Let go of once unmounted
    await act(unmount);
    expect(removeEventListener).toHaveBeenCalledWith('change', onLayoutChange);
  });

  test('should hold each heading with its links in a box of ours while fitted, and give them back in order after', async () => {
    const menu = find(':scope > div', item());
    const nodes = [...menu.childNodes];
    await run();

    openMenu();
    expect([...menu.children].map((child) => child.className)).toEqual([fitMenuColumns]);
    const groups = [...find(`.${fitMenuColumns}`, menu).children];
    // A box per heading, each starting with it
    expect(groups.map((group) => [group.className, group.firstElementChild?.matches('[data-tgl]')])).toEqual(
      [...menu.querySelectorAll('[data-tgl]')].map(() => [fitMenuGroup, true])
    );
    // Every node in them, in order, the space before the first heading left loose
    expect(
      [...find(`.${fitMenuColumns}`, menu).childNodes].flatMap((node) =>
        node instanceof Element && node.classList.contains(fitMenuGroup) ? [...node.childNodes] : [node]
      )
    ).toEqual(nodes);

    windowHeight = 1200;
    openMenu();
    expect([...menu.childNodes]).toEqual(nodes);
    expect(untouched()).toBe(true);
  });

  test('should keep the menu in the window, moved along from under the menu bar as far as it must', async () => {
    menuHeight = 1500;
    windowWidth = 900;
    // The menu bar's place: centring a nearly window-wide menu under it would run it off the right. Stubbed before the
    // links, as a spy on the element after the prototype's would take over the prototype's
    vi.spyOn(required(item().parentElement), 'getBoundingClientRect').mockReturnValue({
      left: 300,
      width: 400
    } as DOMRect);
    linksMeasure(140);
    await run();

    openMenu();

    // Three columns of two 140px links and the gap, flush with the window's right, given from the bar's left
    const menuWidth = 3 * (2 * 140 + 8) + 2 * 8;
    expect(item().style.getPropertyValue(variables.menuLeft)).toBe(`${900 - menuWidth - 300}px`);
  });

  // A scrolling menu: the menu bar's place, the links' width, and a 10px scrollbar once it scrolls
  const scrollingMenu = (linkWidth: number): void => {
    menuHeight = 3000;
    windowWidth = 900;
    // Stubbed before the links, as a spy on the element after the prototype's would take over the prototype's
    vi.spyOn(required(item().parentElement), 'getBoundingClientRect').mockReturnValue({
      left: 300,
      width: 400
    } as DOMRect);
    linksMeasure(linkWidth);
    const menu = find(':scope > div', item());
    Object.defineProperty(menu, 'offsetWidth', { configurable: true, get: () => 310 });
    Object.defineProperty(menu, 'clientWidth', { configurable: true, get: () => 300 });
  };

  test("should count a scrolling menu's scrollbar in keeping it in the window", async () => {
    scrollingMenu(140);
    await run();

    openMenu();

    // Three columns of two 140px links and the gap, and the scrollbar, flush with the window's right
    expect(columns()).toBe(3);
    const menuWidth = 3 * (2 * 140 + 8) + 2 * 8 + 10;
    expect(item().style.getPropertyValue(variables.menuLeft)).toBe(`${900 - menuWidth - 300}px`);
  });

  test('should give a scrolling menu a column fewer when its scrollbar would take it past the window', async () => {
    // Three columns of 292px fit across 900px only without the scrollbar
    scrollingMenu(142);
    await run();

    openMenu();

    expect(columns()).toBe(2);
    expect(item()).toHaveExactClasses([fitMenu, fitMenuScrolls]);
  });

  test('should leave a border out of the scrollbar it measures', async () => {
    scrollingMenu(140);
    // A 2px border either side: 4px of the 14px between its outer and inner widths
    const menu = find(':scope > div', item());
    menu.style.border = '2px solid';
    Object.defineProperty(menu, 'offsetWidth', { configurable: true, get: () => 314 });
    await run();

    openMenu();

    expect(item().style.getPropertyValue(variables.menuScrollbar)).toBe('10px');
  });

  test('should keep two columns at least, even when the scrollbar leaves them a little wide', async () => {
    // Two columns of 296px fill 600px exactly, before the scrollbar
    scrollingMenu(144);
    windowWidth = 600;
    await run();

    openMenu();

    expect(columns()).toBe(2);
  });

  test('should apply live, turned off putting every menu back as the site has it', async () => {
    setSettings({ 'allPages.stickyHeader.fitMenus': false });
    await run();
    openMenu();
    expect(untouched()).toBe(true);

    await changeSettingLive(fitMenus, true);
    openMenu();
    expect(columns()).toBe(2);

    await changeSettingLive(fitMenus, false);
    expect(untouched()).toBe(true);
    openMenu();
    expect(untouched()).toBe(true);
  });

  test('should need no reload while mounted (registered as applied live), and be let go of once unmounted', async () => {
    const unmount = await run();
    expect(isAppliedLive(fitMenus)).toBe(true);

    await act(unmount);

    expect(isAppliedLive(fitMenus)).toBe(false);
  });

  describe('narrowestColumn', () => {
    test.each([
      { name: 'two of the longest link side by side, with the gap', widths: [60.2, 133.4, 118], expected: 275 },
      {
        name: "two of the longest link, leaving out one too long for half the site's own menu, which wraps there anyway",
        widths: [133, 145, 147],
        expected: 298
      },
      { name: "the site's width when every link is that long", widths: [147, 160], expected: 300 }
    ])('should be $name', ({ widths, expected }) => {
      expect(narrowestColumn(widths, 8)).toBe(expected);
    });
  });
});
