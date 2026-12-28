import { find, required, setHtml } from '@ta-x-test';

import { hideAside } from './hide-aside';

describe('staff/walkthrough/walkthrough-preview/hide-aside', () => {
  const main = (): HTMLElement => find('.page main');

  beforeEach(() => {
    setHtml('@ta-x-test-views/staff-walkthrough-preview/in-progress-whole-page.html');
  });

  test('should widen the content and remove the aside', () => {
    hideAside();

    expect(main().classList).toContain('no-aside');
    expect(required(main().parentElement).classList).toContain('no-aside');
    expect(document.querySelector('.page aside')).toBeNull();
  });

  test('should put the page back as it was', () => {
    // Taking the last class off leaves an empty attribute, which changes nothing on the page
    const markup = (): string => document.body.innerHTML.replaceAll(' class=""', '');
    const before = markup();

    hideAside()();

    expect(markup()).toBe(before);
  });

  test("should keep a no-aside class that was the site's own", () => {
    main().classList.add('no-aside');

    hideAside()();

    expect(main().classList).toContain('no-aside');
  });

  test('should still remove the aside, without throwing, when there is no main', () => {
    main().remove();

    hideAside();

    expect(document.querySelector('.page aside')).toBeNull();
    expect(document.querySelectorAll('.no-aside')).toHaveLength(0);
  });
});
