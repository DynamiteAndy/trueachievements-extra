import { isAppliedLive, settings } from '@ta-x-storage';
import { expectAppliesLive, find, readFixture, required, setSettings, tick, withoutUniqueIds } from '@ta-x-test';

import * as asideContent from './aside-content';
import { populateAsideContent } from './populate-aside-content';
import {
  achievementsSection,
  asideHidden,
  fetchPages,
  loadPagePreview,
  loadWalkthroughPreview,
  managePage,
  populate,
  rememberBlud
} from './populate-aside-content.spec-helpers';

const fill = settings.staff.walkthrough.walkthroughPreview.populateAsideContent;

describe('staff/walkthrough/walkthrough-preview/populate-aside-content following its setting', () => {
  beforeEach(loadPagePreview);

  const shown = (): void => {
    expect(find('.page aside').isConnected).toBe(true);
    expect(find('.page main').classList).not.toContain('no-aside');
  };

  test('should hide the side column, fetching nothing, while the setting is off, and fill it once turned on', async () => {
    await rememberBlud();
    const memoizeFetch = fetchPages();
    setSettings({ 'staff.walkthrough.walkthroughPreview.populateAsideContent': false });
    onTestFinished(await populateAsideContent());
    await asideHidden();
    expect(memoizeFetch).not.toHaveBeenCalled();

    fill.value = true;

    await vi.waitFor(() => expect(achievementsSection()).not.toBeNull());
    shown();
  });

  test('should fill and hide the side column as the setting changes, leaving nothing behind', async () => {
    await rememberBlud();
    fetchPages();
    const lookUp = vi.spyOn(asideContent, 'findPreviewsWalkthrough');
    setSettings({ 'staff.walkthrough.walkthroughPreview.populateAsideContent': false });
    onTestFinished(await populateAsideContent());

    await expectAppliesLive(
      fill,
      () => withoutUniqueIds(document.body.innerHTML),
      async () => {
        await lookUp.mock.results.at(-1)?.value;
      }
    );
    expect(achievementsSection()).not.toBeNull();
    shown();
  });

  test('should widen the content before the side column has loaded, while the setting is off', async () => {
    const aside = find('.page aside');
    const { parentElement } = aside;
    aside.remove();
    setSettings({ 'staff.walkthrough.walkthroughPreview.populateAsideContent': false });

    const started = populateAsideContent();
    await tick();
    expect(find('.page main')).toHaveExactClasses(['no-aside']);

    required(parentElement).append(aside);
    onTestFinished(await started);
    await asideHidden();
  });

  test('should leave the content as it is until the side column has loaded, while the setting is on', async () => {
    await rememberBlud();
    fetchPages();
    setSettings({ 'staff.walkthrough.walkthroughPreview.populateAsideContent': true });
    const aside = find('.page aside');
    const { parentElement } = aside;
    aside.remove();

    const started = populateAsideContent();
    await tick();
    expect(find('.page main').classList).not.toContain('no-aside');

    required(parentElement).append(aside);
    onTestFinished(await started);
    await vi.waitFor(() => expect(achievementsSection()).not.toBeNull());
  });

  test('should stay hidden, then come back, when the setting changes with nothing to show', async () => {
    loadWalkthroughPreview();
    fetchPages({
      [managePage]: readFixture('@ta-x-test-views/staff-manage-walkthrough/no-walkthrough-selected.html')
    });
    await populate();
    await asideHidden();

    fill.value = false;
    await asideHidden();
    fetchPages();
    fill.value = true;

    await vi.waitFor(() => expect(achievementsSection()).not.toBeNull());
    shown();
  });

  test('should count as applied live until it stops, putting the side column back', async () => {
    setSettings({ 'staff.walkthrough.walkthroughPreview.populateAsideContent': false });
    const stop = await populateAsideContent();
    await asideHidden();
    expect(isAppliedLive(fill)).toBe(true);

    stop();

    expect(isAppliedLive(fill)).toBe(false);
    shown();
  });
});
