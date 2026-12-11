import { siteCssBodyClass } from '../../../test/support/fixtures';

import { trimSiteCss } from './site-css';

describe('dev/capture/site-css', () => {
  const fixture = '<div class="page"><a class="vc"><span>Comments</span></a></div>';

  // The page's sheet holding `css`, trimmed against the fixture's markup
  const trimmed = (css: string) => {
    const sheet = document.createElement('style');
    sheet.textContent = css;
    document.head.appendChild(sheet);
    onTestFinished(() => sheet.remove());
    return trimSiteCss(
      [sheet.sheet!.cssRules],
      new DOMParser().parseFromString(`<body>${fixture}</body>`, 'text/html'),
      'ta'
    );
  };
  const rules = (css: string): string[] => css.split('\n').slice(1);

  test('should start with the body class setHtml reads back, and say what was kept', () => {
    const { css, summary } = trimmed('.vc { color: red; }\n.gone { color: blue; }');

    expect(css.split('\n')[0]).toBe('/* body class: "ta" */');
    expect(siteCssBodyClass(css)).toEqual(['ta']);
    expect(summary).toBe('Site CSS: the 1 of its 2 rules that match, each with only its selectors that match.');
  });

  test('should keep only the selectors that match, matching the body class, states and pseudo-elements left off', () => {
    const { css } = trimmed(
      '.vc > span, .gone { display: none; } body.ta .page { margin: 0px; } .vc:hover::before { content: "x"; }'
    );

    expect(rules(css)).toEqual([
      '.vc > span { display: none; }',
      'body.ta .page { margin: 0px; }',
      '.vc:hover::before { content: "x"; }'
    ]);
  });

  test('should keep an @media around the rules it holds that match, and leave out the ones with none', () => {
    const { css, summary } = trimmed(
      '@media (min-width: 576px) { .vc > span { display: inline; } .gone { color: red; } } ' +
        '@media (min-width: 992px) { .gone { color: blue; } } @keyframes spin { to { opacity: 0; } }'
    );

    expect(rules(css)).toEqual(['@media (min-width: 576px) {', '  .vc > span { display: inline; }', '}']);
    expect(summary).toContain('Left out: Keyframes.');
  });

  test('should refuse a page with our own stylesheet on it, or CSS that matches nothing', () => {
    expect(() => trimmed('.trueachievement-extras .vc { color: red; }')).toThrow('capture it in capture mode');
    expect(() => trimmed('.ta-x-extra-reviews { color: red; }')).toThrow('our own stylesheet');
    expect(() => trimmed('.gone { color: red; }')).toThrow("none of the page's 1 CSS rules match");
  });
});
