import { accessibilityViolations, siteViolations } from './axe';
import { setHtml, testStylesAttribute } from './document';

describe('test/support/axe', () => {
  // The site's page with a part holding the site's own fault (an image with no alt) and a link whose label a rule of
  // ours hides, as a feature's stylesheet could
  const page = (): Element => {
    setHtml('@ta-x-test-views/game-reviews/adventure-time-official-review-only.html', { styles: true });
    document.head.querySelector(`[${testStylesAttribute}="ours"]`)?.append('.ta-x-axe-spec-hidden { display: none }');
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="axe-spec"><img src="/site.png" id="site"><a href="/comments" id="comments"><span class="ta-x-axe-spec-hidden">Comments</span></a></div>'
    );

    return document.getElementById('axe-spec') as Element;
  };

  test("should list every fault in the part, the site's and ours", async () => {
    expect(await accessibilityViolations(page())).toEqual([
      { rule: 'image-alt', elements: ['#site'] },
      { rule: 'link-name', elements: ['#comments'] }
    ]);
  });

  test("should read the site's faults without our stylesheet, and put it back after", async () => {
    const part = page();
    const sheets = (): string[] =>
      [...document.head.querySelectorAll(`[${testStylesAttribute}]`)].map(
        (sheet) => sheet.getAttribute(testStylesAttribute) ?? ''
      );

    const site = await siteViolations(part);

    expect([...site.keys()]).toEqual(['image-alt']);
    expect(sheets()).toEqual(['site', 'ours']);
  });

  test("should leave out the site's faults, keeping ours and what our code adds", async () => {
    const part = page();
    const site = await siteViolations(part);

    part.insertAdjacentHTML('beforeend', '<img src="/ours.png" id="ours">');

    expect(await accessibilityViolations(part, { except: site })).toEqual([
      { rule: 'image-alt', elements: ['#ours'] },
      { rule: 'link-name', elements: ['#comments'] }
    ]);
  });
});
