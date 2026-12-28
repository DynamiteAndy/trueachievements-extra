import { click, elementOf, find, mountForTest, pressKey } from '@ta-x-test';
import { AskLoaderStyles } from '@ta-x-ui';

import { relatedSites, type RelatedRow, type RelatedSiteId } from '../related-guides';

import { RelatedPanel, type RelatedLink, type RelatedPanelProps } from './RelatedPanel';

describe('game/extra-guides/RelatedPanel', () => {
  const site = (id: RelatedSiteId) => relatedSites.find((related) => related.id === id) ?? relatedSites[0];
  // Grand Theft Auto V's "A Friendship Resurrected" on its other versions
  const ps4: RelatedRow = {
    site: 'truetrophies',
    href: 'https://www.truetrophies.com/a228466/a-friendship-resurrected-trophy',
    name: 'Grand Theft Auto V (PS4)',
    guides: 1
  };
  const xbox360: RelatedRow = {
    site: 'trueachievements',
    href: 'https://www.trueachievements.com/a184427/a-friendship-resurrected-achievement',
    name: 'Grand Theft Auto V (Xbox 360)',
    guides: 3
  };
  const link = (row: RelatedRow, changes: Partial<RelatedLink> = {}): Record<string, RelatedLink> => ({
    [row.href]: { url: row.href, importing: false, read: null, ...changes }
  });
  const props: RelatedPanelProps = {
    site: site('truetrophies'),
    rows: [ps4],
    unread: false,
    links: link(ps4),
    onImport: () => undefined,
    onRemove: () => undefined
  };
  const render = (overrides: Partial<RelatedPanelProps>): HTMLElement =>
    elementOf(mountForTest(<RelatedPanel {...props} {...overrides} />, document.body));
  const status = (panel: HTMLElement) => find('li span', panel);
  const message = (panel: HTMLElement) => panel.querySelector('[aria-live] > div, [aria-live] > p')?.textContent ?? '';
  const versionsText = (panel: HTMLElement) =>
    [...panel.querySelectorAll(':scope > p.small')].map((p) => p.textContent);

  test("says what the tab is, linking the site's home page", () => {
    const panel = render({});
    const about = [...panel.querySelectorAll('p')].find((p) => p.textContent.startsWith("This achievement's guides"));

    expect(about?.textContent).toBe(
      "This achievement's guides on its other versions at TrueTrophies.com, shown at the top of its solutions."
    );
    expect(find('a', about ?? panel).getAttribute('href')).toBe('https://www.truetrophies.com/');
  });

  test.each([
    { state: 'being read', overrides: { rows: null }, text: "Reading the achievement's versions…" },
    {
      state: "couldn't be read",
      overrides: { rows: null, unread: true },
      text: "Couldn't read the achievement's versions. Reload the page to try again."
    },
    {
      state: 'none with guides',
      overrides: { rows: [] },
      text: "None of this achievement's versions on TrueTrophies.com have guides."
    }
  ])('says when the versions are $state, with no list', ({ overrides, text }) => {
    const panel = render(overrides);

    expect(versionsText(panel)).toEqual([text]);
    expect(panel.querySelector('ul')).toBeNull();
  });

  test('lists each version with guides, linking its page, with Import until it is read', () => {
    const panel = render({});

    expect(find('li > a', panel).textContent).toBe('Grand Theft Auto V (PS4)');
    expect(find('li > a', panel).getAttribute('href')).toBe(ps4.href);
    expect(find('[role="button"]', status(panel)).textContent).toBe('Import');
    expect(find('[role="button"]', status(panel)).getAttribute('aria-label')).toBe(
      'Import 1 guide from Grand Theft Auto V (PS4)'
    );
  });

  test.each(['click', 'Enter'])('imports on %s, keeping the focus on the row', (how) => {
    const onImport = vi.fn();
    const panel = render({ onImport });
    const importLink = find('[role="button"]', status(panel));

    if (how === 'click') {
      click(importLink);
    } else {
      importLink.focus();
      pressKey(importLink, 'Enter');
    }

    expect(onImport).toHaveBeenCalledExactlyOnceWith(ps4.href);
    expect(document.activeElement).toBe(status(panel));
  });

  test.each([
    { state: 'importing', changes: { importing: true }, text: 'Importing…' },
    { state: 'waiting its turn', changes: { importing: true, waiting: true }, text: 'Waiting…' },
    { state: 'read', changes: { read: [] }, text: '0 guides' }
  ])("shows a version's status while $state", ({ changes, text }) => {
    expect(status(render({ links: link(ps4, changes) })).textContent).toBe(text);
  });

  test('offers Remove only once a version is imported, as a guide link does, and focuses its status after', () => {
    const guide = { title: 'A Friendship Resurrected', href: ps4.href, guide: '<p>Guide</p>' };
    const onRemove = vi.fn();

    expect(render({}).querySelector('a[title="Remove"]')).toBeNull();

    const panel = render({ links: link(ps4, { read: [guide] }), onRemove });
    const remove = find<HTMLAnchorElement>('a[title="Remove"]', panel);

    expect(remove.getAttribute('aria-label')).toBe('Remove Grand Theft Auto V (PS4)');
    click(remove);
    expect(onRemove).toHaveBeenCalledExactlyOnceWith(ps4.href);
    expect(document.activeElement).toBe(status(panel));
  });

  test('counts what a version read', () => {
    const guide = { title: 'A Friendship Resurrected', href: ps4.href, guide: '<p>Guide</p>' };

    expect(status(render({ links: link(ps4, { read: [guide] }) })).textContent).toBe('1 guide');
    expect(
      status(
        render({ rows: [xbox360], site: site('trueachievements'), links: link(xbox360, { read: [guide, guide] }) })
      ).textContent
    ).toBe('2 guides');
  });

  test("says it's reading a site's version in a new tab, and where to look once it's slow", () => {
    const importing = render({ links: link(ps4, { importing: true }) });

    expect(importing.querySelector(`.${AskLoaderStyles.articleLoader}`)).not.toBeNull();
    expect(message(importing)).toContain("TrueTrophies doesn't let me fetch its guides");

    expect(message(render({ links: link(ps4, { importing: true, slow: true }) }))).toBe(
      "This is taking a while: check the achievement's tab, or open the achievement's page yourself and close that tab."
    );
  });

  test('shows no new-tab message for TrueAchievements, whose versions are fetched', () => {
    const panel = render({
      site: site('trueachievements'),
      rows: [xbox360],
      links: link(xbox360, { importing: true })
    });

    expect(panel.querySelector(`.${AskLoaderStyles.articleLoader}`)).toBeNull();
    expect(status(panel).textContent).toBe('Importing…');
  });

  test.each([
    {
      id: 'truetrophies' as const,
      row: ps4,
      text: "Nothing was read from the achievement's page. Import tries again, or open the achievement's page yourself, then reload this page."
    },
    {
      id: 'trueachievements' as const,
      row: xbox360,
      text: "Nothing was read from the achievement's page. Import tries again."
    }
  ])('says when a $id import read nothing, offering Import again', ({ id, row, text }) => {
    const panel = render({ site: site(id), rows: [row], links: link(row, { failed: true }) });

    expect(message(panel)).toBe(text);
    expect(find('[role="button"]', status(panel)).textContent).toBe('Import');
  });
});
