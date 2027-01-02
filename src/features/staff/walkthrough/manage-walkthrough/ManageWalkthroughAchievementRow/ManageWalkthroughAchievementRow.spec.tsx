import { elementOf, find, mountForTest, setHtml } from '@ta-x-test';

import styles from '../styles';

import { ManageWalkthroughAchievementRow } from './ManageWalkthroughAchievementRow';

describe('ManageWalkthroughAchievementRow', () => {
  beforeEach(() => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
  });

  test('should render a site table row with a linked achievement and no page', () => {
    const tbody = find('#scrolllstWalkthroughAchievementID tbody');
    const root = mountForTest(
      <ManageWalkthroughAchievementRow name="Damage Dealer" href="/a274848/damage-dealer-achievement" />,
      tbody
    );

    expect(elementOf(root).tagName).toBe('TR');
    expect([...elementOf(root).children].map((cell) => cell.className)).toEqual(['point', 'c1', 'c2', 'dlop plain']);
    expect(find('.c1 a.title', root.element).getAttribute('href')).toBe('/a274848/damage-dealer-achievement');
    expect(find('.c1', root.element).textContent).toBe('Damage Dealer');
    expect(find('.c2', root.element).textContent).toBe('');
  });

  test('should render the name as text', () => {
    const tbody = find('#scrolllstWalkthroughAchievementID tbody');
    const root = mountForTest(<ManageWalkthroughAchievementRow name="<b>Damage Dealer</b>" href="/a274848" />, tbody);

    expect(find('.c1 a', root.element).textContent).toBe('<b>Damage Dealer</b>');
    expect(find('.c1 a', root.element).children).toHaveLength(0);
  });

  test("should give the name its version, then a link to each other version's page after a comma", () => {
    const tbody = find('#scrolllstWalkthroughAchievementID tbody');
    const root = mountForTest(
      <ManageWalkthroughAchievementRow
        name="Damage Dealer"
        href="/a274848"
        label="X360"
        others={[
          { label: 'GFWL', game: 'Asdivine Dios (GFWL)', href: '/a974848' },
          { label: 'XBO/Windows', game: 'Asdivine Dios (Xbox One)', href: '/a874848' }
        ]}
      />,
      tbody
    );

    const versions = find('.c1', root.element);
    expect(versions.textContent).toBe('Damage Dealer (X360), (GFWL), (XBO/Windows)');
    expect(find(':scope > a', versions).textContent).toBe('Damage Dealer (X360)');
    // Kept whole, the commas not links
    const others = find(`:scope > .${styles.manageWalkthroughOtherVersions}`, versions);
    expect(
      [...others.querySelectorAll('a')].map(
        (link) => `${link.textContent} -> ${link.getAttribute('href')} [${link.title}]`
      )
    ).toEqual(['(GFWL) -> /a974848 [Asdivine Dios (GFWL)]', '(XBO/Windows) -> /a874848 [Asdivine Dios (Xbox One)]']);
  });

  test("should leave the name as the cell's only link, unwrapped, with no other versions", () => {
    const tbody = find('#scrolllstWalkthroughAchievementID tbody');
    const root = mountForTest(
      <ManageWalkthroughAchievementRow name="Damage Dealer" href="/a274848" others={[]} />,
      tbody
    );

    expect([...find('.c1', root.element).children].map((child) => child.tagName)).toEqual(['A']);
  });
});
