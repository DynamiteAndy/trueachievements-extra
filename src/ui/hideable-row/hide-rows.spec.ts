import * as page from '@ta-x-page';
import { required } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { hideRows } from './hide-rows';

describe('hideRows', () => {
  const markup = ['a', 'b', 'c'].map((name) => `<tr id="${name}"><td>${name}</td><td></td></tr>`).join('');
  const rows = (...names: string[]) =>
    names.map((name) => ({
      element: required(document.querySelector<HTMLElement>(`#${name}`)),
      method: 'table' as const,
      hiddenBy: 'a filter'
    }));
  const hidden = (): string[] => [...document.querySelectorAll('[data-row-hidden="true"]')].map(({ id }) => id);

  beforeEach(() => {
    document.body.innerHTML = `<table class="list"><tbody>${markup}</tbody></table>`;
  });

  test("should keep a list's other hidden rows when some are given back, and leave the list as it was after", () => {
    const before = document.body.innerHTML;
    const giveBackFirst = hideRows(rows('a', 'b'), '.list');
    const giveBackLast = hideRows(rows('c'), '.list');
    expect(hidden()).toEqual(['a', 'b', 'c']);

    giveBackFirst();
    expect(hidden()).toEqual(['c']);

    giveBackLast();
    expect(document.body.innerHTML).toBe(before);
  });

  test('should keep an opened row open when another is given back', async () => {
    const giveBackFirst = hideRows(rows('a'), '.list');
    onTestFinished(hideRows(rows('b', 'c'), '.list'));
    await act(() => required(document.querySelector<HTMLElement>('#b [role="button"]')).click());
    expect(hidden()).toEqual(['a', 'c']);

    await act(() => giveBackFirst());

    expect(hidden()).toEqual(['c']);
  });

  test("should show a list's rows once, however many it hides", () => {
    const show = vi.fn<page.PartsRoot['show']>();
    vi.spyOn(page, 'sharedRootOf').mockReturnValue({ slotOf: vi.fn(), partsOf: () => ({ show }) });

    onTestFinished(hideRows(rows('a', 'b', 'c'), '.list'));

    expect(show).toHaveBeenCalledOnce();
    expect(show.mock.lastCall?.[0]).toHaveLength(3);
  });

  test('should still hide a row outside every list', () => {
    onTestFinished(hideRows(rows('a'), '.another-list'));

    expect(hidden()).toEqual(['a']);
  });
});
