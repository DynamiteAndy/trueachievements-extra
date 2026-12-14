import * as taxPage from '@ta-x-page';
import { StaffRegex } from '@ta-x-site';
import {
  find,
  inBackground,
  outcome,
  required,
  setHtml,
  setSettings,
  stillParsing,
  tick,
  useFakeTimers
} from '@ta-x-test';

import { autoSelectFirst } from './auto-select-first';

describe('staff/walkthrough/manage-walkthrough/auto-select-first', () => {
  const rowLinks = (): HTMLAnchorElement[] => [
    ...document.querySelectorAll<HTMLAnchorElement>('#scrolllstWalkthroughID a')
  ];

  // Keeps the rows' links from opening their walkthroughs. Returns how often each has been clicked
  const watchRows = (): (() => number[]) => {
    const clicks = rowLinks().map((link) => vi.spyOn(link, 'click').mockImplementation(() => {}));

    return () => clicks.map((click) => click.mock.calls.length);
  };

  beforeEach(() => {
    setSettings({ 'staff.walkthrough.manageWalkthrough.autoSelectFirst': true });
    vi.spyOn(StaffRegex.Walkthroughs.Test, 'manageWalkthroughUrlWithWalkthroughId').mockReturnValue(false);
  });

  test('should open the first walkthrough when none is selected', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/no-walkthrough-selected.html');
    const clickCounts = watchRows();

    await autoSelectFirst();

    expect(clickCounts()).toEqual([1, 0]);
  });

  test('should open it in a background tab before the tab is looked at', async () => {
    useFakeTimers();
    setHtml('@ta-x-test-views/staff-manage-walkthrough/no-walkthrough-selected.html');
    inBackground();
    const clickCounts = watchRows();

    const { settled } = await outcome(autoSelectFirst());

    expect(settled).toBe(true);
    expect(clickCounts()).toEqual([1, 0]);
  });

  test('should leave a selected walkthrough', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
    const clickCounts = watchRows();

    await autoSelectFirst();

    expect(clickCounts()).toEqual([0, 0, 0]);
  });

  test('should leave a selected walkthrough whose row is parsed after the others', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html');
    const clickCounts = watchRows();
    const selectedRow = find('#lstWalkthroughIDselectedrow');
    const rows = required(selectedRow.parentElement);
    selectedRow.remove();
    const finishParsing = stillParsing();

    const selecting = autoSelectFirst();
    await tick();
    rows.append(selectedRow);
    finishParsing();
    await selecting;

    expect(clickCounts()).toEqual([0, 0, 0]);
  });

  test.each([
    { name: 'while it is off', on: false, onWalkthrough: false },
    { name: 'on a walkthrough', on: true, onWalkthrough: true }
  ])('should open nothing $name', async ({ on, onWalkthrough }) => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/no-walkthrough-selected.html');
    setSettings({ 'staff.walkthrough.manageWalkthrough.autoSelectFirst': on });
    vi.spyOn(StaffRegex.Walkthroughs.Test, 'manageWalkthroughUrlWithWalkthroughId').mockReturnValue(onWalkthrough);
    const clickCounts = watchRows();

    await autoSelectFirst();

    expect(clickCounts()).toEqual([0, 0]);
  });

  test('should do nothing, without throwing, when the list never shows', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/no-walkthrough-selected.html');
    find('#lstWalkthroughID').remove();
    vi.spyOn(taxPage, 'waitForElement').mockResolvedValue(null);

    await expect(autoSelectFirst()).resolves.toBeUndefined();
  });

  test('should do nothing, without throwing, when the list has rows but no link', async () => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/no-walkthrough-selected.html');
    rowLinks().forEach((link) => link.remove());

    await expect(autoSelectFirst()).resolves.toBeUndefined();
  });
});
