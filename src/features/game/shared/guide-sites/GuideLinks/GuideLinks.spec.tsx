import { faPencil } from '@fortawesome/free-solid-svg-icons/faPencil';
import { faPlus } from '@fortawesome/free-solid-svg-icons/faPlus';
import { faSpinner } from '@fortawesome/free-solid-svg-icons/faSpinner';
import { faXmark } from '@fortawesome/free-solid-svg-icons/faXmark';
import { counted } from '@ta-x-lib';
import sheet from '@ta-x-scss/index.scss';
import { click, elementOf, find, mountForTest, pressKey, required } from '@ta-x-test';
import { AskLoaderStyles, EditableHeaderStyles, rootClass, toastMessage } from '@ta-x-ui';
import { useState } from 'preact/hooks';
import { act } from 'preact/test-utils';

import { guideLinkSelectors, slowImportText } from '../guide-links.spec-helpers';
import styles from '../styles';

import { GuideLinks, type GuideLink, type GuideLinksProps } from './GuideLinks';

describe('game/shared/guide-sites/GuideLinks', () => {
  // Metal Gear Solid HD Edition's games on PlaystationTrophies
  const mgs2 = 'https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/guide/';
  const mgs3 = 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/';
  const props: GuideLinksProps<GuideLink> = {
    site: 'Playstation Trophies',
    links: [],
    status: ({ guides }) => (guides === null ? null : counted(guides, 'guide')),
    multiple: true,
    summary: "This game's guides from PlaystationTrophies.org, shown at the top of each achievement's solutions.",
    askInformation: 'Please enter a direct link to this game from PlaystationTrophies.org',
    askLabel: 'PlaystationTrophies Url',
    onAdd: () => true,
    onRemove: () => undefined,
    onImport: () => undefined
  };
  const render = (overrides: Partial<GuideLinksProps<GuideLink>>): HTMLElement =>
    elementOf(mountForTest(<GuideLinks {...props} {...overrides} />, document.body));
  const form = (panel: HTMLElement | null) => panel?.querySelector(`.${AskLoaderStyles.askLoaderAsk}`) ?? null;
  const rows = (panel: HTMLElement | null) => [...(panel?.querySelectorAll(guideLinkSelectors.row) ?? [])];

  test('asks for a link straight away when there are none, like the ask panel', () => {
    const panel = render({});

    expect(panel.querySelector(`.${styles.guideLinksList}`)).toBeNull();
    expect(find('p', form(panel)).textContent).toBe(
      'Please enter a direct link to this game from PlaystationTrophies.org'
    );
    expect(find('label', form(panel)).textContent).toBe('PlaystationTrophies Url');
  });

  test("lists the game's pages with their guides' status, keeping the field behind +", () => {
    const panel = render({
      links: [
        { url: mgs2, guides: 46, importing: false },
        { url: mgs3, guides: null, importing: false }
      ]
    });

    expect(rows(panel)).toHaveLength(2);
    expect(find('p', panel).textContent).toBe(
      "This game's guides from PlaystationTrophies.org, shown at the top of each achievement's solutions."
    );
    expect(rows(panel).map((row) => find('a', row).textContent)).toEqual([
      'metal-gear-solid-2-hd/guide/',
      'metal-gear-solid-3-snake-eater-hd/guide/'
    ]);
    expect(find('a', rows(panel)[0]).getAttribute('href')).toBe(mgs2);
    expect(find('span', rows(panel)[0]).textContent).toBe('46 guides');
    expect(find(guideLinkSelectors.importLink, rows(panel)[1]).textContent).toBe('Import');
    expect(form(panel)).toBeNull();
    expect(find(`${guideLinkSelectors.addLink} svg path`, panel).getAttribute('d')).toBe(faPlus.icon[4]);

    click(find(guideLinkSelectors.addLink, panel));

    expect(find<HTMLInputElement>('input[type="submit"]', form(panel)).value).toBe('Add');
    expect(panel.querySelector(guideLinkSelectors.addLink)).toBeNull();
    // The summary already explains the tab, so the field comes without the ask's text
    expect(required(form(panel)).querySelector('p')).toBeNull();
  });

  // Read out as it changes: the region is there before an import, its text swapped in it (one added with its text isn't
  // announced), and the summary outside it, so it isn't read out each time an import ends
  test('says what an import is doing in one region read out as it changes, the summary outside it', async () => {
    let setLinks: (links: GuideLink[]) => void = () => undefined;
    const Panel = () => {
      const [links, set] = useState<GuideLink[]>([{ url: mgs2, guides: null, importing: false }]);
      setLinks = set;
      return <GuideLinks {...props} links={links} />;
    };
    const container = document.createElement('div');
    await act(() => {
      mountForTest(<Panel />, container);
    });
    const region = find(`.${styles.guideLinksStatus}`, container);

    expect([region.getAttribute('aria-live'), region.textContent]).toEqual(['polite', '']);
    expect(container.textContent).toContain("This game's guides from PlaystationTrophies.org");

    await act(() => setLinks([{ url: mgs2, guides: null, importing: true, slow: true }]));
    expect(find(`.${styles.guideLinksStatus}`, container)).toBe(region);
    expect(region.textContent).toMatch(/^This is taking a while/);

    await act(() => setLinks([{ url: mgs2, guides: null, importing: false, failed: true }]));
    expect(find(`.${styles.guideLinksStatus}`, container)).toBe(region);
    expect(region.textContent).toMatch(/^Nothing was read from the guide page/);
  });

  // The loader and what's happening take the summary's place while a page imports, above the list
  test("shows the loader and says what's happening while a page's guides are imported, in the summary's place", () => {
    const panel = render({ links: [{ url: mgs2, guides: null, importing: true }] });

    expect(find('span', rows(panel)[0]).textContent).toBe('Importing…');
    const importing = find(guideLinkSelectors.importing, panel);
    expect(required(importing.parentElement).nextElementSibling).toBe(
      panel.querySelector(`.${EditableHeaderStyles.editableHeader}`)
    );
    expect(find('svg path', importing).getAttribute('d')).toBe(faSpinner.icon[4]);
    expect(find('p.small', importing).textContent).toBe(
      "Playstation Trophies doesn't let me fetch its guides, so I'm reading them from the guide page in a new tab. If " +
        "it doesn't finish, switch to that tab: Playstation Trophies may want you to confirm you're not a bot."
    );
    expect(panel.textContent).not.toContain('This game');
  });

  // The list shows with an ask loader round it or without one (a sister site's tab)
  test('spins the loader at its own size, not the width of the tab', () => {
    const style = document.createElement('style');
    style.textContent = sheet;
    document.head.append(style);
    document.body.classList.add(rootClass);

    const panel = render({ links: [{ url: mgs2, guides: null, importing: true }] });
    const { width, animationName } = getComputedStyle(find('svg', find(guideLinkSelectors.importing, panel)));

    expect({ width, animationName }).toEqual({ width: '80px', animationName: 'ta-x-spin' });
  });

  // The import running is the slow one; another of the site's waits its turn
  test('says where to look instead once an import is taking a while, and not once it has finished', () => {
    const slowPanel = render({
      links: [
        { url: mgs2, guides: null, importing: true, slow: true },
        { url: mgs3, guides: null, importing: true, waiting: true }
      ]
    });
    const finished = render({ links: [{ url: mgs3, guides: 46, importing: false, slow: true }] });

    expect(slowImportText(slowPanel)).toBe(
      'This is taking a while: check the guide tab, or open the guide page yourself and close that tab.'
    );
    expect(slowPanel.querySelectorAll(`${guideLinkSelectors.importing} > p`)).toHaveLength(1);
    expect(rows(slowPanel).map((row) => find('span', row).textContent)).toEqual(['Importing…', 'Waiting…']);
    expect(finished.querySelector(guideLinkSelectors.importing)).toBeNull();
  });

  test('says nothing was read once an import ends empty, until another starts', () => {
    const failed = render({ links: [{ url: mgs2, guides: null, importing: false, failed: true }] });
    const retrying = render({
      links: [
        { url: mgs2, guides: null, importing: false, failed: true },
        { url: mgs3, guides: null, importing: true }
      ]
    });

    expect(find('p.small', failed).textContent).toBe(
      'Nothing was read from the guide page. Import tries again, or open the guide page yourself, then reload this page.'
    );
    expect(failed.querySelector(guideLinkSelectors.importing)).toBeNull();
    expect(find(guideLinkSelectors.importLink, rows(failed)[0]).textContent).toBe('Import');
    expect(retrying.textContent).not.toContain('Nothing was read');
  });

  test('passes on what was typed, then hides the field again once it was added', () => {
    const onAdd = vi.fn(() => true);
    const panel = render({ links: [{ url: mgs2, guides: 46, importing: false }], onAdd });
    click(find(guideLinkSelectors.addLink, panel));
    find<HTMLInputElement>('input[type="text"]', form(panel)).value = mgs3;

    const event = click(find('input[type="submit"]', form(panel)));

    expect(onAdd).toHaveBeenCalledExactlyOnceWith(mgs3);
    expect(event.defaultPrevented).toBe(true);
    expect(form(panel)).toBeNull();
  });

  test("lists the first page once it's added, as the feature re-renders straight away", () => {
    const root = mountForTest(<GuideLinks {...props} />, document.body);
    const onAdd = (url: string) => {
      root.render(<GuideLinks {...props} links={[{ url, guides: null, importing: true }]} onAdd={onAdd} />);
      return true;
    };
    root.render(<GuideLinks {...props} onAdd={onAdd} />);
    find<HTMLInputElement>('input[type="text"]', form(root.element)).value = mgs2;

    click(find('input[type="submit"]', form(root.element)));

    expect(rows(root.element)).toHaveLength(1);
    expect(form(root.element)).toBeNull();
  });

  test.each([
    ['re-renders straight away', true],
    ['re-renders afterwards', false]
  ])("moves the focus to the first page's status once it's added, as its form goes (a feature that %s)", (_, now) => {
    const root = mountForTest(<GuideLinks {...props} />, document.body);
    const withLink = (url: string) =>
      root.render(<GuideLinks {...props} links={[{ url, guides: null, importing: true }]} onAdd={onAdd} />);
    let added = '';
    const onAdd = (url: string) => {
      if (now) {
        withLink(url);
      } else {
        added = url;
      }

      return true;
    };
    root.render(<GuideLinks {...props} onAdd={onAdd} />);
    const field = find<HTMLInputElement>('input[type="text"]', form(root.element));
    field.value = mgs2;
    field.focus();

    click(find('input[type="submit"]', form(root.element)));
    if (!now) {
      withLink(added);
    }

    expect(document.activeElement).toBe(find('span[tabindex="-1"]', rows(root.element)[0]));
    expect(document.activeElement?.textContent).toBe('Importing…');
  });

  test("leaves the focus alone when a page isn't added to an empty list, even once links come some other way", () => {
    const root = mountForTest(<GuideLinks {...props} onAdd={() => false} />, document.body);
    const field = find<HTMLInputElement>('input[type="text"]', form(root.element));
    field.value = 'not-a-guide-page';
    field.focus();

    click(find('input[type="submit"]', form(root.element)));

    expect(document.activeElement).toBe(field);

    root.render(<GuideLinks {...props} links={[{ url: mgs2, guides: null, importing: true }]} onAdd={() => false} />);

    expect(document.activeElement).not.toBe(find('span[tabindex="-1"]', rows(root.element)[0]));
  });

  test("keeps the field and what was typed when it isn't a guide page", () => {
    const panel = render({ onAdd: () => false });
    find<HTMLInputElement>('input[type="text"]', form(panel)).value = 'not-a-guide-page';

    click(find('input[type="submit"]', form(panel)));

    expect(find<HTMLInputElement>('input[type="text"]', form(panel)).value).toBe('not-a-guide-page');
  });

  test("says in a warning toast why a link wasn't added, in the page's own wording", () => {
    toastMessage.value = null;
    const panel = render({
      onAdd: () => false,
      wording: { page: 'review page', content: 'reviews', tab: 'review tab' }
    });
    find<HTMLInputElement>('input[type="text"]', form(panel)).value = 'not-a-review-page';

    click(find('input[type="submit"]', form(panel)));

    expect(toastMessage.value).toStrictEqual({
      text: "That isn't a game's review page on Playstation Trophies",
      type: 'warning'
    });
  });

  test('shows no toast when a link is added, or nothing was typed', () => {
    toastMessage.value = null;
    const onAdd = vi.fn(() => true);
    const panel = render({ onAdd });

    click(find('input[type="submit"]', form(panel)));
    find<HTMLInputElement>('input[type="text"]', form(panel)).value = mgs2;
    click(find('input[type="submit"]', form(panel)));

    expect(onAdd).toHaveBeenCalledExactlyOnceWith(mgs2);
    expect(toastMessage.value).toBeNull();
  });

  test('removes or imports a page without following its link', () => {
    const onRemove = vi.fn();
    const onImport = vi.fn();
    const panel = render({ links: [{ url: mgs3, guides: null, importing: false }], onRemove, onImport });

    const importClick = click(find(guideLinkSelectors.importLink, panel));
    const remove = find(guideLinkSelectors.removeLink, panel);
    expect(find('svg path', remove).getAttribute('d')).toBe(faXmark.icon[4]);
    const removeClick = click(remove);

    expect(onImport).toHaveBeenCalledExactlyOnceWith(mgs3);
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(mgs3);
    expect([importClick.defaultPrevented, removeClick.defaultPrevented]).toEqual([true, true]);
  });

  test.each([
    { name: 'Enter', key: 'Enter' },
    { name: 'Space', key: ' ' }
  ])('removes, imports or opens the field to add a page with $name, as buttons', ({ key }) => {
    const onRemove = vi.fn();
    const onImport = vi.fn();
    const panel = render({ links: [{ url: mgs3, guides: null, importing: false }], onRemove, onImport });
    const controls = [guideLinkSelectors.importLink, guideLinkSelectors.removeLink, guideLinkSelectors.addLink].map(
      (selector) => find(selector, panel)
    );

    expect(controls.map((control) => control.getAttribute('role'))).toEqual(['button', 'button', 'button']);
    expect(controls.map((control) => pressKey(control, key).defaultPrevented)).toEqual([true, true, true]);
    expect(onImport).toHaveBeenCalledExactlyOnceWith(mgs3);
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(mgs3);
    expect(form(panel)).not.toBeNull();
  });

  // The links as the panel above them keeps them: a remove takes the row away, an import marks it importing
  const Panel = ({ initial }: { initial: GuideLink[] }) => {
    const [links, setLinks] = useState(initial);

    return (
      <GuideLinks
        {...props}
        links={links}
        onRemove={(url) => setLinks((current) => current.filter((link) => link.url !== url))}
        onImport={(url) =>
          setLinks((current) => current.map((link) => (link.url === url ? { ...link, importing: true } : link)))
        }
      />
    );
  };

  // The × goes with its row, so the focus goes to the next row's ×, the last one left, or the field once none is
  test("puts the focus on the next page's remove once one is removed, the new last one's, then on the field", async () => {
    const mgs5 = 'https://www.playstationtrophies.org/game/metal-gear-solid-v-the-phantom-pain/guide/';
    const panel = elementOf(
      mountForTest(
        <Panel
          initial={[
            { url: mgs2, guides: 46, importing: false },
            { url: mgs3, guides: 12, importing: false },
            { url: mgs5, guides: 50, importing: false }
          ]}
        />,
        document.body
      )
    );
    const removes = () => [...panel.querySelectorAll<HTMLElement>(guideLinkSelectors.removeLink)];
    expect(removes().map((remove) => remove.getAttribute('aria-label'))).toEqual([
      'Remove metal-gear-solid-2-hd/guide/',
      'Remove metal-gear-solid-3-snake-eater-hd/guide/',
      'Remove metal-gear-solid-v-the-phantom-pain/guide/'
    ]);

    await act(() => {
      click(removes()[2]);
    });
    expect(document.activeElement).toBe(removes()[1]);
    expect(removes()).toHaveLength(2);

    await act(() => {
      click(removes()[0]);
    });
    expect(document.activeElement).toBe(removes()[0]);
    expect(removes()[0].getAttribute('aria-label')).toBe('Remove metal-gear-solid-3-snake-eater-hd/guide/');

    await act(() => {
      click(removes()[0]);
    });
    expect(document.activeElement).toBe(find('input[type="text"]', form(panel)));
  });

  // Import goes from under the focus as the row starts importing: the row's status, read out as it changes, takes it
  test("keeps the focus on a page's status once Import is pressed, and has it read out", async () => {
    const panel = elementOf(
      mountForTest(<Panel initial={[{ url: mgs3, guides: null, importing: false }]} />, document.body)
    );
    const status = find(`${guideLinkSelectors.row} > span`, panel);
    expect(status.getAttribute('aria-live')).toBe('polite');

    await act(() => {
      click(find(guideLinkSelectors.importLink, panel));
    });

    expect(document.activeElement).toBe(status);
    expect(status.textContent).toBe('Importing…');
  });

  test('changes the only link instead of adding one, when the site allows a single page', () => {
    const panel = render({
      site: 'XboxAchievements',
      multiple: false,
      links: [{ url: 'https://www.xboxachievements.com/game/mass-effect/guide/', guides: 49, importing: false }]
    });
    const change = find(guideLinkSelectors.addLink, panel);

    expect(change.getAttribute('title')).toBe('Change the XboxAchievements guide page');
    expect(find('svg path', change).getAttribute('d')).toBe(faPencil.icon[4]);

    click(change);

    expect(find<HTMLInputElement>('input[type="submit"]', form(panel)).value).toBe('Change');
  });

  // Opened by + (or the pencil), the field can be closed without adding
  test('closes the field opened by + with its Cancel, adding nothing, and shows + again', () => {
    const onAdd = vi.fn(() => true);
    const panel = render({ links: [{ url: mgs2, guides: 46, importing: false }], onAdd });
    click(find(guideLinkSelectors.addLink, panel));

    click(find('input[value="Cancel"]', form(panel)));

    expect(form(panel)).toBeNull();
    expect(onAdd).not.toHaveBeenCalled();
    expect(panel.querySelector(guideLinkSelectors.addLink)).not.toBeNull();
  });

  test("has no Cancel on the first link's field, which shows while there are none", () => {
    const panel = render({ links: [] });

    expect(required(form(panel)).querySelector('input[value="Cancel"]')).toBeNull();
  });
  // The site's a { outline: 0 !important } takes the browser's ring off these link-buttons: ours puts one back, keyboard only
  test("has a keyboard focus ring on Import, each × and the + / pencil, over the site's", () => {
    // As lightningcss writes it, compared without spaces
    const css = sheet.replace(/\s+/g, '');

    expect(css).toContain(
      'body.trueachievement-extras.ta-x-guide-links[role=button]:focus-visible{outline-offset:2px;outline:2pxsolid!important}'
    );
  });
});
