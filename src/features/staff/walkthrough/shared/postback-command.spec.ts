import { arriveFrom, find, setHtml } from '@ta-x-test';

import {
  changesWalkthrough,
  recordPostbackCommands,
  takePostbackCommand,
  walkthroughMayHaveChanged
} from './postback-command';

describe('staff/walkthrough/shared/postback-command', () => {
  // The manage page's own controls, clicked (or changed) without the site's handler running: the recorder listens
  // ahead of it, and this stops the event right after
  const fire = (selector: string, type: 'click' | 'change' = 'click'): void => {
    document.addEventListener(type, (event) => event.stopImmediatePropagation(), { capture: true, once: true });
    find(selector).dispatchEvent(new Event(type, { bubbles: true }));
  };
  const pageDelete = `a[href*="'lstWalkthroughPagesD'"]`;

  beforeEach(() => {
    setHtml('@ta-x-test-views/staff-manage-walkthrough/eight-pages-before-move.html');
  });

  test.each([
    { control: "Save's onclick", selector: '#btnSave', type: 'click', command: 'btnSave_click' },
    {
      control: "a walkthrough's javascript: link",
      selector: `a[href*="'lstWalkthroughIDE'"]`,
      type: 'click',
      command: 'lstWalkthroughIDE'
    },
    {
      control: "the status filter's onchange",
      selector: '#ddlStatusFilter',
      type: 'change',
      command: 'ddlStatusFilter'
    }
  ] as const)('should record the command of $control as it fires', ({ selector, type, command }) => {
    const stop = recordPostbackCommands();
    fire(selector, type);
    stop();

    expect(takePostbackCommand()).toEqual({ command, deletes: false });
  });

  // Opening a select is a click; only picking from it posts the page back
  test('should record nothing when a select is clicked but left as it was', () => {
    const stop = recordPostbackCommands();
    fire('#ddlStatusFilter');
    stop();

    expect(takePostbackCommand()).toBeNull();
  });

  test('should record a delete, posted with the confirmation', () => {
    const stop = recordPostbackCommands();
    fire(pageDelete);
    stop();

    expect(takePostbackCommand()).toEqual({ command: 'lstWalkthroughPagesD', deletes: true });
  });

  test('should record the control around what was clicked, and nothing for a link that posts nothing back', () => {
    onTestFinished(recordPostbackCommands());
    fire(`${pageDelete} img`);
    expect(takePostbackCommand()?.command).toBe('lstWalkthroughPagesD');

    fire('a[title="Edit page"]');

    expect(takePostbackCommand()).toBeNull();
  });

  test('should hand a command back once, and stop recording when told', () => {
    const stop = recordPostbackCommands();
    fire('#btnSave');
    stop();

    expect(takePostbackCommand()?.command).toBe('btnSave_click');
    expect(takePostbackCommand()).toBeNull();
    fire('#btnSave');
    expect(takePostbackCommand()).toBeNull();
  });

  test.each([
    ['nothing recorded (a reload)', null, true],
    ['a save', { command: 'btnSave_click', deletes: false }, true],
    ['a delete', { command: 'lstWalkthroughGamesE', deletes: true }, true],
    ['a command it does not know', { command: 'btnAddGame', deletes: false }, true],
    ['Clear Cache', { command: 'btnClearCache', deletes: false }, true],
    ['Ready for review', { command: 'btnReadyForReview_click', deletes: false }, true],
    ["a page's reorder", { command: 'lstWalkthroughPagesL', deletes: false }, true],
    ["a page's delete", { command: 'lstWalkthroughPagesD', deletes: true }, true],
    ['picking a page', { command: 'lstWalkthroughPagesE', deletes: false }, false],
    ['picking a walkthrough', { command: 'lstWalkthroughIDE', deletes: false }, false],
    ['a list sort', { command: 'lstWalkthroughPagesH', deletes: false }, false],
    ['a filter', { command: 'ddlStatusFilter', deletes: false }, false],
    ['Add page (only the form)', { command: 'btnAddPage', deletes: false }, false],
    ["the walkthrough page's page picker", { command: 'sddWalkthroughPageID', deletes: false }, false]
  ])('should tell whether %s may have changed the walkthrough', (_kind, postback, changes) => {
    expect(changesWalkthrough(postback)).toBe(changes);
  });

  describe('whether the walkthrough may have changed', () => {
    const recordSort = (): void => {
      const stop = recordPostbackCommands();
      fire(`a[href*="'lstWalkthroughIDH'"]`);
      stop();
    };

    // The table links and the preview's side column both ask, and reading the command forgets it
    test('should give everything that asks on a page the same answer', () => {
      recordSort();
      arriveFrom(window.location.href);

      expect([walkthroughMayHaveChanged(), walkthroughMayHaveChanged()]).toEqual([false, false]);
    });

    test('should be no on a visit from another page, forgetting what an earlier page recorded', () => {
      recordSort();
      arriveFrom('https://www.trueachievements.com/staff');

      expect(walkthroughMayHaveChanged()).toBe(false);
      expect(takePostbackCommand()).toBeNull();
    });

    test('should be yes on a page posted back with nothing recorded', () => {
      arriveFrom(window.location.href);

      expect(walkthroughMayHaveChanged()).toBe(true);
    });
  });
});
