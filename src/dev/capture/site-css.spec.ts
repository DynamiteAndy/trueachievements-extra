import { rebaseUrls, selectorsForOurs, siteCssBodyClass, trimSiteCss } from './site-css';

describe('dev/capture/site-css', () => {
  const origin = 'https://www.trueachievements.com';
  const sheetAddress = `${origin}/vcss/1/v5/bundles/achievement.min.css`;
  const fixture = '<div class="page" data-theme="light"><a class="vc"><span>Comments</span></a></div>';

  // A sheet holding `css`, as the page has it
  const sheetOf = (css: string): CSSRuleList => {
    const sheet = document.createElement('style');
    sheet.textContent = css;
    document.head.appendChild(sheet);
    onTestFinished(() => sheet.remove());
    return sheet.sheet!.cssRules;
  };
  // The sheet holding `css`, linked from the site's bundles, trimmed against the fixture's markup
  const trimmed = (css: string) =>
    trimSiteCss(
      [{ rules: sheetOf(css), base: sheetAddress, href: sheetAddress }],
      new DOMParser().parseFromString(`<body>${fixture}</body>`, 'text/html'),
      'ta',
      origin
    );
  const rules = (css: string): string[] => css.split('\n').slice(1);

  test('should start with the body class setHtml reads back, and say what was kept', () => {
    const { css, summary } = trimmed('.vc { color: red; }\n.gone { color: blue; }');

    expect(css.split('\n')[0]).toBe('/* body class: "ta" */');
    expect(siteCssBodyClass(css)).toEqual(['ta']);
    expect(summary).toBe(
      'Site CSS: the 1 of its 2 rules that match (both themes), each with only its selectors that match; fonts and ' +
        'animations whole.'
    );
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

  test("should keep both themes' rules from a capture in one, so a story can switch theme", () => {
    const { css } = trimmed(
      '.page[data-theme="dark"] .vc { color: white; } [data-theme="light"] .vc { color: black; } .gone[data-theme] { x: y; }'
    );

    expect(rules(css)).toEqual([
      '.page[data-theme="dark"] .vc { color: white; }',
      '[data-theme="light"] .vc { color: black; }'
    ]);
  });

  test('should keep @media, @supports and @container around their matching rules, and drop the ones with none', () => {
    const { css, summary } = trimmed(
      '@media (min-width: 576px) { .vc > span { display: inline; } .gone { color: red; } } ' +
        '@media (min-width: 992px) { .gone { color: blue; } } ' +
        '@supports (display: grid) { .page { display: grid; } } ' +
        '@container (min-width: 400px) { .vc { color: red; } }'
    );

    expect(rules(css)).toEqual([
      '@media (min-width: 576px) {',
      '  .vc > span { display: inline; }',
      '}',
      '@supports (display: grid) {',
      '  .page { display: grid; }',
      '}',
      '@container (min-width: 400px) {',
      '  .vc { color: red; }',
      '}'
    ]);
    expect(summary).not.toContain('Left out');
  });

  test('should leave out other at-rules and name them in the summary', () => {
    // Built by hand, as happy-dom drops @import (and @layer, @page) when it parses a sheet
    const imported = { cssText: '@import url("x.css");' } as CSSRule;
    const { css, summary } = trimSiteCss(
      [
        {
          rules: [...sheetOf('.vc { color: red; }'), imported],
          base: sheetAddress,
          href: sheetAddress
        }
      ],
      new DOMParser().parseFromString(`<body>${fixture}</body>`, 'text/html'),
      'ta',
      origin
    );

    expect(rules(css)).toEqual(['.vc { color: red; }']);
    expect(summary).toMatch(/ Left out: @import\.$/);
  });

  test('should leave out @page, which Chrome gives an empty selectorText', () => {
    const page = { cssText: '@page { margin: 1cm; }', selectorText: '' } as unknown as CSSRule;
    const { css, summary } = trimSiteCss(
      [{ rules: [...sheetOf('.vc { color: red; }'), page], base: sheetAddress, href: sheetAddress }],
      new DOMParser().parseFromString(`<body>${fixture}</body>`, 'text/html'),
      'ta',
      origin
    );

    expect(rules(css)).toEqual(['.vc { color: red; }']);
    expect(summary).toMatch(/ Left out: @page\.$/);
  });

  test("should keep fonts and animations whole, and turn every url() into one that loads where it's shown", () => {
    const { css } = trimmed(
      '@font-face { font-family: "ta"; src: url("../../fonts/ta.ttf?v=17"); } ' +
        '@keyframes spin { to { opacity: 0; } } ' +
        '.vc { background: url(../../sprites/flags.png) no-repeat; } ' +
        '.page { background-image: url("https://psnprofiles.com/lib/img/icon.png"), url("data:image/png;base64,AA"); }'
    );

    expect(css).toContain('src: url("/vcss/1/fonts/ta.ttf?v=17")');
    expect(css).toMatch(/@keyframes spin \{ (100%|to) \{ opacity: 0; \} \}/);
    expect(css).toContain('.vc { background: url("/vcss/1/sprites/flags.png") no-repeat; }');
    expect(css).toContain('url("https://psnprofiles.com/lib/img/icon.png"), url("data:image/png;base64,AA")');
  });

  test('should refuse a page with our own stylesheet on it, or CSS that matches nothing', () => {
    expect(() => trimmed('.trueachievement-extras .vc { color: red; }')).toThrow('capture it in capture mode');
    expect(() => trimmed('.ta-x-extra-reviews { color: red; }')).toThrow('our own stylesheet');
    expect(() => trimmed('.gone { color: red; }')).toThrow("none of the page's 1 CSS rules match");
  });

  test('should read the selectors our components match, without states and theme, each once', () => {
    const live = new DOMParser().parseFromString(
      '<body class="ta"><div class="main"><div class="ta-x-guides"><a class="button">Import</a></div></div></body>',
      'text/html'
    );
    const sheets = [
      {
        rules: sheetOf(
          '.main .button:hover { color: red; }\n[data-theme="dark"] .main .button { color: pink; }\n' +
            '@media (min-width: 1px) { .main > div > a, .unused { color: blue; } }\n.vc { color: gray; }\n' +
            ':unknown-thing { color: gold; }'
        ),
        base: sheetAddress
      }
    ];

    expect(selectorsForOurs(sheets, [...live.querySelectorAll('.ta-x-guides, .ta-x-guides *')])).toEqual([
      '.main .button',
      '.main > div > a'
    ]);
  });

  test('should also keep the rules that use a selector our components use, with their states, and count them', () => {
    const { css, summary } = trimSiteCss(
      [
        {
          rules: sheetOf('.main .button:hover { color: red; }\n.vc { color: blue; }\n.unused { color: gray; }'),
          base: sheetAddress
        }
      ],
      new DOMParser().parseFromString(`<body>${fixture}</body>`, 'text/html'),
      'ta',
      origin,
      ['.main .button']
    );

    expect(rules(css)).toEqual(['.main .button:hover { color: red; }', '.vc { color: blue; }']);
    expect(summary).toContain(' 1 selectors kept for our components.');
  });

  test('should leave a url() it can read nothing from as it was', () => {
    expect(rebaseUrls('a { b: url(#mask); c: url("blob:x"); }', sheetAddress, origin)).toBe(
      'a { b: url(#mask); c: url("blob:x"); }'
    );
  });
});
