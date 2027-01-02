import { settings } from '@ta-x-storage';
import {
  changeSettingLive,
  find,
  mountForTest,
  pressKey,
  required,
  setHtml,
  setSettings,
  visibleTabs
} from '@ta-x-test';
import { hideClass, TabsStyles } from '@ta-x-ui';
import { act } from 'preact/test-utils';

import styles from '../styles';

import { EmojiPicker } from './EmojiPicker';

describe('all-pages/emojis/EmojiPicker', () => {
  const groups = [
    { group: 'Smileys & Emotion', emojis: [{ char: '😀', name: 'grinning face' }] },
    { group: 'Flags', emojis: [{ char: '🏁', name: 'chequered flag' }] }
  ];

  const render = (): HTMLElement | null =>
    mountForTest(<EmojiPicker textareaId="txtQuickReply" groups={groups} />, document.body).element;
  // A tab panel's id: its group's page-unique id (useTabs), then the tab's
  const panelId = (id: string) => expect.stringMatching(new RegExp(`^ta-x-tabs-group-\\d+-${id}$`));
  // A tab's panel, found by the end of its id
  const panelOf = (picker: HTMLElement | null, id: string) =>
    required(picker).querySelector(`[role="tabpanel"][id$="-${id}"]`);

  test('renders the picker with its hook classes, a toggle button and the hidden panel', () => {
    const picker = render();

    expect(required(picker).className).toBe(`${styles.jsEmojis} ${styles.emojis}`);
    expect(find('a', picker).getAttribute('onclick')).toBe('DropdownButtonPanel_Toggle(this); return false;');
    expect(find(`.${styles.jsEmojiDropdown}`, picker).className).toBe(
      `smileydropdown dropdownbuttonpanel ${styles.jsEmojiDropdown}`
    );
    // Shown by the site's dropdown toggle
    expect(find<HTMLElement>(`.${styles.jsEmojiDropdown}`, picker).style.display).toBe('none');
  });

  // The site takes the browser's ring off its links, and the text box below would cover the edge of one outside it
  test("rings its toggle button from the keyboard, inside its edge, over the site's own rule for links", () => {
    setHtml('@ta-x-test-views/forum-thread/gta-vi-walkthrough-not-published.html', { styles: true });
    const toggle = find<HTMLElement>('a', render());
    toggle.focus();

    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(toggle);
    expect([outlineStyle, outlineWidth, outlineOffset]).toEqual(['solid', '2px', '-2px']);
  });

  // The browser's own ring is near black, which barely shows on the dark theme's panel
  test('rings its tabs and emojis from the keyboard in the colour of their text, inside their edge', () => {
    setHtml('@ta-x-test-views/forum-thread/gta-vi-walkthrough-not-published.html', { styles: true });
    const picker = render();
    const tab = find<HTMLElement>('[role="tab"]', picker);
    const emoji = find<HTMLElement>('[role="tabpanel"] > span', picker);

    for (const item of [tab, emoji]) {
      item.tabIndex = 0;
      item.focus();
      const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(item);
      expect([outlineStyle, outlineWidth, outlineOffset]).toEqual(['solid', '2px', '-2px']);
    }
  });

  test("puts the site's smileys and controller buttons first, then each emoji group", () => {
    const picker = render();

    expect([...required(picker).querySelectorAll(`.${TabsStyles.tabsLink}`)].map((link) => link.textContent)).toEqual([
      'TrueAchievements',
      'Controller',
      'Smileys & Emotion',
      'Flags'
    ]);
    expect([...required(picker).querySelectorAll(`.${TabsStyles.tabsContent}`)].map((content) => content.id)).toEqual([
      panelId('trueachievements'),
      panelId('controller'),
      panelId('smileysemotion'),
      panelId('flags')
    ]);
  });

  test("gives each picker's tabs ids of their own, so two on a page don't share them", () => {
    const ids = (picker: HTMLElement | null) => [
      ...[...required(picker).querySelectorAll(`.${TabsStyles.tabsContent}`)].map((content) => content.id),
      ...[...required(picker).querySelectorAll(`.${TabsStyles.tabsLink}`)].map((link) =>
        link.getAttribute('aria-controls')
      )
    ];
    const first = ids(render());
    const second = ids(render());

    expect(new Set([...first, ...second]).size).toBe(8);
    // Each tab still controls its own picker's panel
    expect(first.slice(4)).toEqual(first.slice(0, 4));
    expect(second.slice(4)).toEqual(second.slice(0, 4));
  });

  test('shows the first tab, and switches tabs, keeping each item ready to insert', async () => {
    const picker = render();
    const links = [...required(picker).querySelectorAll<HTMLElement>(`.${TabsStyles.tabsLink}`)];

    expect(visibleTabs(picker)).toEqual([panelId('trueachievements')]);
    expect(links[0].getAttribute('aria-selected')).toBe('true');

    await act(() => links[3].click());

    expect(visibleTabs(picker)).toEqual([panelId('flags')]);
    expect(links.map((link) => link.getAttribute('aria-selected'))).toEqual(['false', 'false', 'false', 'true']);
  });

  test("builds any later tab's items the first time it's opened, and keeps them", async () => {
    const picker = render();
    const links = [...required(picker).querySelectorAll<HTMLElement>(`.${TabsStyles.tabsLink}`)];
    const items = (id: string) => required(panelOf(picker, id)).querySelectorAll(':scope > span');

    // The site's smileys straight away, no other tab's yet
    expect(items('trueachievements')).toHaveLength(20);
    expect(items('controller')).toHaveLength(0);
    expect(items('smileysemotion')).toHaveLength(0);
    expect(items('flags')).toHaveLength(0);

    await act(() => links[1].click());

    expect(items('controller')).toHaveLength(40);
    expect(items('flags')).toHaveLength(0);

    await act(() => links[3].click());
    const flag = items('flags')[0];

    expect(items('flags')).toHaveLength(1);
    expect(items('smileysemotion')).toHaveLength(0);

    // Switching away and back keeps the same items, not new ones
    await act(() => links[2].click());
    await act(() => links[3].click());

    expect(items('smileysemotion')).toHaveLength(1);
    expect(items('flags')[0]).toBe(flag);
  });

  test('shows the emojis of the ticked skin tones, following a tick while a tab is open', async () => {
    const people = [
      { char: '👍', name: 'thumbs up' },
      { char: '👍🏻', name: 'thumbs up: light skin tone' },
      { char: '👪', name: 'family' }
    ];
    const picker = mountForTest(
      <EmojiPicker textareaId="txtQuickReply" groups={[{ group: 'People & Body', emojis: people }]} />,
      document.body
    ).element;
    await act(() => find<HTMLElement>('[aria-controls$="-peoplebody"]', picker).click());
    const shown = () =>
      [...required(panelOf(picker, 'peoplebody')).querySelectorAll(':scope > span')].map((item) => item.textContent);

    expect(shown()).toEqual(['👍', '👪']);

    await changeSettingLive(settings.allPages.emojiSkinTones.light, true);
    expect(shown()).toEqual(['👍', '👍🏻', '👪']);

    await changeSettingLive(settings.allPages.emojiSkinTones.yellow, false);
    expect(shown()).toEqual(['👍🏻', '👪']);
    // Still on the tab it was on
    expect(visibleTabs(picker)).toEqual([panelId('peoplebody')]);
  });

  test("hides the site's buttons it stands in for, and gives them back when it goes", async () => {
    // The site's smiley and controller buttons, each the toolbar div holding it
    setHtml('@ta-x-test-views/forum-thread/gta-vi-walkthrough-not-published.html');
    const siteButtons = [
      ...document.querySelectorAll('#aeb_txtQuickReply .smileydropdown, #aeb_txtQuickReply .controllerbuttondropdown')
    ].map((button) => required(button.closest('.formatbuttons > div')));
    const hidden = () => siteButtons.map((button) => button.classList.contains(hideClass));
    const toolbar = document.createElement('div');

    const picker = mountForTest(
      <EmojiPicker textareaId="txtQuickReply" groups={[]} siteButtons={siteButtons} />,
      toolbar
    );

    expect(siteButtons).toHaveLength(2);
    expect(hidden()).toEqual([true, true]);

    await act(() => picker.unmount());

    expect(toolbar.querySelector(`.${styles.jsEmojis}`)).toBeNull();
    expect(hidden()).toEqual([false, false]);
  });

  test("inserts each emoji into the given textarea through the site's InsertAtCursor", async () => {
    const picker = render();
    await act(() => find<HTMLElement>('[aria-controls$="-flags"]', picker).click());
    const emoji = find('span', panelOf(picker, 'flags'));

    expect(emoji.textContent).toBe('🏁');
    expect(emoji.getAttribute('title')).toBe('chequered flag');
    expect(emoji.getAttribute('onclick')).toBe(
      `InsertAtCursor('txtQuickReply','🏁', '${styles.jsEmojiDropdown}'); return false;`
    );
  });

  // Its click runs the site's inline InsertAtCursor in the page, as a mouse click does
  test.each([
    { panel: 'trueachievements', key: 'Enter' },
    { panel: 'controller', key: ' ' },
    { panel: 'flags', key: 'Enter' }
  ])("inserts an item from the $panel tab with the keyboard ('$key'), focusable and named", async ({ panel, key }) => {
    const picker = render();
    await act(() => find<HTMLElement>(`[aria-controls$="-${panel}"]`, picker).click());
    const item = find('span', panelOf(picker, panel));
    const click = vi.fn();
    item.addEventListener('click', click);

    expect([item.tabIndex, item.getAttribute('role')]).toEqual([0, 'button']);
    expect(item.getAttribute('aria-label') ?? item.querySelector('img')?.alt).toBeTruthy();
    expect(pressKey(item, key).defaultPrevented).toBe(true);
    expect(click).toHaveBeenCalledOnce();
  });

  describe("a panel's items as one Tab stop", () => {
    const people = [
      { char: '👍', name: 'thumbs up' },
      { char: '👍🏻', name: 'thumbs up: light skin tone' },
      { char: '👎', name: 'thumbs down' },
      { char: '👎🏻', name: 'thumbs down: light skin tone' },
      { char: '👪', name: 'family' }
    ];

    // The open People & Body panel, its items by their character
    const openPeople = async () => {
      setSettings({ 'allPages.emojiSkinTones.light': true });
      const picker = mountForTest(
        <EmojiPicker textareaId="txtQuickReply" groups={[{ group: 'People & Body', emojis: people }]} />,
        document.body
      ).element;
      await act(() => find<HTMLElement>('[aria-controls$="-peoplebody"]', picker).click());
      const items = () => [
        ...required(panelOf(picker, 'peoplebody')).querySelectorAll<HTMLElement>(':scope > [role="button"]')
      ];

      return {
        item: (char: string) => required(items().find(({ textContent }) => textContent === char)),
        stops: () =>
          items()
            .filter(({ tabIndex }) => tabIndex === 0)
            .map(({ textContent }) => textContent)
      };
    };

    test.each([
      { key: 'ArrowRight', from: '👍', to: '👍🏻' },
      { key: 'ArrowRight', from: '👪', to: '👍' },
      { key: 'ArrowLeft', from: '👎', to: '👍🏻' },
      { key: 'ArrowLeft', from: '👍', to: '👪' },
      { key: 'Home', from: '👎', to: '👍' },
      { key: 'End', from: '👍🏻', to: '👪' }
    ])('should move from $from to $to with $key, the stop with the focus', async ({ key, from, to }) => {
      const { item, stops } = await openPeople();
      expect(stops()).toEqual(['👍']);

      expect(pressKey(item(from), key).defaultPrevented).toBe(true);

      expect(document.activeElement).toBe(item(to));
      expect(stops()).toEqual([to]);
    });

    test('should leave other keys to the browser', async () => {
      const { item, stops } = await openPeople();

      expect(['ArrowDown', 'Tab', 'a'].map((key) => pressKey(item('👍'), key).defaultPrevented)).toEqual([
        false,
        false,
        false
      ]);
      expect(stops()).toEqual(['👍']);
    });

    test('should still have a stop when the skin tone of the one it was on goes', async () => {
      const { item, stops } = await openPeople();
      pressKey(item('👍'), 'ArrowRight');
      expect(stops()).toEqual(['👍🏻']);

      await changeSettingLive(settings.allPages.emojiSkinTones.light, false);

      expect(stops()).toEqual(['👍']);
    });
  });
});
