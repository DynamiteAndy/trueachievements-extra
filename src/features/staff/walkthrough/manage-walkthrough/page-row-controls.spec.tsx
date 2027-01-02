import { find, setHtml } from '@ta-x-test';

import { addPageRowControls } from './page-row-controls';

describe('staff/walkthrough/manage-walkthrough/page-row-controls', () => {
  const deleteCells = (): HTMLTableCellElement[] => [
    ...document.querySelectorAll<HTMLTableCellElement>('#scrolllstWalkthroughPages td.dlop')
  ];
  const deleteLinks = (): (string | null)[] =>
    deleteCells().map((cell) => cell.querySelector('a')?.getAttribute('href') ?? null);

  describe('a page open on an In progress walkthrough', () => {
    beforeEach(() => {
      setHtml('@ta-x-test-views/staff-manage-walkthrough/edit-page-selected.html');
    });

    test('should give every row, the open page included, the delete link it has with no page open', () => {
      onTestFinished(addPageRowControls());

      expect(deleteLinks()).toEqual([
        "javascript:Postback('lstWalkthroughPagesD','29225',true)",
        "javascript:Postback('lstWalkthroughPagesD','29226',true)",
        "javascript:Postback('lstWalkthroughPagesD','29269',true)"
      ]);
      deleteCells().forEach((cell) => {
        expect(cell.className).toBe('dlop');
        expect(find('img', cell).getAttribute('src')).toBe('/images/Delete.gif');
        expect(find('img', cell).getAttribute('alt')).toBe('Delete Item');
      });
    });

    // The same three pages captured with no page open, after Cancel
    test('should give every row the order dropdown and delete cells the site gives it with no page open', () => {
      const cellsOf = (): { attributes: string[]; options: string[][]; deleteLink: string }[] =>
        [...document.querySelectorAll('#scrolllstWalkthroughPages tr')].map((row) => {
          const select = find('td.reorder select', row);

          return {
            attributes: ['id', 'name', 'class', 'onchange'].map((name) => `${name}=${select.getAttribute(name)}`),
            options: [...select.querySelectorAll('option')].map((option) => [
              option.getAttribute('value') ?? '',
              option.textContent,
              // The attribute, which the site sends: happy-dom misreads its own `.selected` on the capture
              String(option.hasAttribute('selected'))
            ]),
            deleteLink: find('td.dlop', row).innerHTML.trim()
          };
        });
      setHtml('@ta-x-test-views/staff-manage-walkthrough/edit-page-cancelled.html');
      const site = cellsOf();
      setHtml('@ta-x-test-views/staff-manage-walkthrough/edit-page-selected.html');

      onTestFinished(addPageRowControls());

      expect(cellsOf()).toEqual(site);
      expect(
        [...document.querySelectorAll('#scrolllstWalkthroughPages tr')].map((row) =>
          [...row.children].map((cell) => cell.className)
        )
      ).toEqual(Array(3).fill(['point', 'c1', 'c2', 'c3', 'c4', 'reorder', 'dlop']));
    });

    test('should give the rows back exactly on undo', () => {
      const before = find('#scrolllstWalkthroughPages').outerHTML;

      addPageRowControls()();

      expect(find('#scrolllstWalkthroughPages').outerHTML).toBe(before);
    });
  });

  test('should leave a row without a page id alone', () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/edit-page-selected.html');
    find('#lstWalkthroughPagesselectedrow .c1 a').remove();
    find('#lstWalkthroughPagesselectedrow .c2 a').remove();
    find('#lstWalkthroughPagesselectedrow .c3 a').remove();

    onTestFinished(addPageRowControls());

    expect(deleteLinks()).toEqual([
      "javascript:Postback('lstWalkthroughPagesD','29225',true)",
      null,
      "javascript:Postback('lstWalkthroughPagesD','29269',true)"
    ]);
  });

  test('should leave a row without a page number alone', () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/edit-page-selected.html');
    find('#lstWalkthroughPagesselectedrow .c1 a').textContent = '';

    onTestFinished(addPageRowControls());

    expect(deleteLinks()).toEqual([
      "javascript:Postback('lstWalkthroughPagesD','29225',true)",
      null,
      "javascript:Postback('lstWalkthroughPagesD','29269',true)"
    ]);
  });

  // A page added to a published walkthrough: the site gives its rows no delete, so neither do we
  test('should add nothing on a walkthrough not In progress', () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/edit-page-selected.html');
    find<HTMLInputElement>('#txtStatus').value = 'Published';

    onTestFinished(addPageRowControls());

    expect(deleteLinks()).toEqual([null, null, null]);
  });

  test('should add every saved row while a new page is being added', () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/add-page-form.html');

    onTestFinished(addPageRowControls());

    expect(deleteLinks()).toEqual([
      "javascript:Postback('lstWalkthroughPagesD','29225',true)",
      "javascript:Postback('lstWalkthroughPagesD','29226',true)"
    ]);
    expect(
      [...document.querySelectorAll('#scrolllstWalkthroughPages td.reorder select')].map((select) =>
        [...select.querySelectorAll('option')].map((option) => [
          option.getAttribute('value') ?? '',
          String(option.hasAttribute('selected'))
        ])
      )
    ).toEqual([
      [
        ['', 'false'],
        ['1', 'true'],
        ['2', 'false']
      ],
      [
        ['', 'false'],
        ['1', 'false'],
        ['2', 'true']
      ]
    ]);
  });
});
