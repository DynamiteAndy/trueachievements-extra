import { condense, type CondenseOptions } from './condense';

// The condensed markup of a page with `html` as its body
const condensed = (html: string, options: CondenseOptions = {}): string =>
  condense(new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html'), options);

describe('dev/capture/condense', () => {
  test('should sanitise as the skill says: our elements, scripts, hidden inputs, handlers, queries, long values', () => {
    const out = condensed(
      `<div class="row ta-x-added">ours</div><script>x()</script><input type="hidden" value="s">
       <a href="/game/X?gamerid=1" onclick="go()">game</a><a href="javascript:Postback('a','b')">post</a>
       <span data-q="a=1&b=2" data-kind="row" title="${'t'.repeat(301)}">kept</span>`
    );

    expect(out).not.toContain('ours');
    expect(out).not.toContain('<script');
    expect(out).not.toContain('type="hidden"');
    expect(out).toContain('<a href="/game/X">game</a>');
    expect(out).toContain('<a href="#">post</a>');
    expect(out).toContain('<span data-kind="row">kept</span>');
  });

  // The site's CSS shows a progress bar's data-af as its text
  test('should keep data attributes holding text with an =, and drop those holding an address', () => {
    const out = condensed(
      '<div class="progress-bar" data-af="1,384 tracked gamers (13% - TA Ratio = 2.72)" data-url="/a?b=1">bar</div>'
    );

    expect(out).toContain('<div class="progress-bar" data-af="1,384 tracked gamers (13% - TA Ratio = 2.72)">bar</div>');
  });

  test('should remove our elements by their class names, and keep site classes that only contain ta-x', () => {
    const out = condensed(
      '<p class="meta-xbox">site</p><p class="js-ta-x-menu">js</p><p class="row mce-ta-x-group">mce</p>'
    );

    expect(out).toContain('<p class="meta-xbox">site</p>');
    expect(out).not.toContain('js');
    expect(out).not.toContain('mce');
  });

  test('should keep only the parts under test, with their ancestors', () => {
    const out = condensed(
      '<header>menu</header><main><aside>side</aside><div class="newsitem"><p>news</p></div></main><footer>f</footer>',
      { keep: ['.newsitem'] }
    );

    expect(out).toContain('<main><div class="newsitem"><p>news</p></div></main>');
    expect(out).not.toContain('menu');
    expect(out).not.toContain('side');
    expect(out).not.toContain('<footer');
  });

  test('should cut repeated rows to the ones picked, in page order, and say when a row is missing', () => {
    const table =
      '<table><tbody><tr><td>0</td></tr><tr><td>1</td></tr><tr><td>2</td></tr><tr><td>3</td></tr></tbody></table>';

    const out = condensed(table, { rows: [{ selector: 'tbody tr', indices: [3, 1] }] });

    expect([...out.matchAll(/<td>(\d)<\/td>/g)].map((match) => match[1])).toEqual(['1', '3']);
    expect(() => condensed(table, { rows: [{ selector: 'tbody tr', indices: [4] }] })).toThrow(
      'tbody tr has 4 rows (0 to 3), so no row 4'
    );
  });

  test('should keep the hidden inputs named, and only those', () => {
    const form =
      '<form><input type="hidden" name="txtSearchLookupID" value="1"><input type="hidden" name="__EVENTTARGET" value="">' +
      '<input type="text" name="txtSearch"></form>';

    const out = condensed(form, { keepHidden: ['txtSearchLookupID'] });

    expect([...out.matchAll(/<input [^>]*name="(\w+)"/g)].map((match) => match[1])).toEqual([
      'txtSearchLookupID',
      'txtSearch'
    ]);
  });

  test("should keep a named hidden input's long value (the view state) as its name, and refuse a name that matches nothing", () => {
    const form =
      `<form><input type="hidden" name="__VIEWSTATE" value="${'a'.repeat(301)}">` +
      '<input type="hidden" name="__VIEWSTATEGENERATOR" value="38092CF7"></form>';

    expect(condensed(form, { keepHidden: ['__VIEWSTATE', '__VIEWSTATEGENERATOR'] })).toBe(
      '<form><input type="hidden" name="__VIEWSTATE" value="__VIEWSTATE">' +
        '<input type="hidden" name="__VIEWSTATEGENERATOR" value="38092CF7"></form>'
    );
    expect(() => condensed(form, { keepHidden: ['txtSearchLookupID'] })).toThrow(
      'no hidden input is named txtSearchLookupID'
    );
  });

  test('should keep the attributes named as the site wrote them, and refuse a name no element has', () => {
    const markup =
      `<a href="javascript:__doPostBack('ctl00$Main$lnk','')" onclick="return confirm('Sure?')" style="color: red">` +
      'go</a><span onmouseover="x()">tip</span>';

    expect(condensed(markup, { keepAttributes: ['onclick', 'href', 'style'] })).toBe(
      `<a href="javascript:__doPostBack('ctl00$Main$lnk','')" onclick="return confirm('Sure?')" style="color: red">` +
        'go</a><span>tip</span>'
    );
    expect(() => condensed(markup, { keepAttributes: ['onchange'] })).toThrow(
      'no element has an attribute named onchange'
    );
  });

  test('should keep the query parameters named on the links that have them, even past the length limit', () => {
    const store = `https://www.xbox.com/en-GB/games/store/${'a'.repeat(300)}/9MZ8F6B0SL7M`;
    const links =
      `<a href="/ext?u=${encodeURIComponent(store)}&amp;s=tracking">buy</a>` +
      '<a href="/ext?s=tracking">other</a><a href="/game/X?gamerid=1">game</a>';

    const out = condensed(links, { keepQuery: ['u'] });

    expect([...out.matchAll(/<a href="([^"]*)"/g)].map((match) => match[1])).toEqual([
      `/ext?u=${encodeURIComponent(store)}`,
      '/ext',
      '/game/X'
    ]);
  });

  test("should take the query off a form's action as off a link, bar the parameters named", () => {
    const form = '<form method="post" action="/privatemessage.aspx?pmid=123&amp;gamerid=456"></form>';

    expect(condensed(form, {})).toBe('<form method="post" action="/privatemessage.aspx"></form>');
    expect(condensed(form, { keepQuery: ['pmid'] })).toBe(
      '<form method="post" action="/privatemessage.aspx?pmid=123"></form>'
    );
  });

  test('should refuse a query parameter name that no link has', () => {
    expect(() => condensed('<a href="/ext?s=1">buy</a>', { keepQuery: ['u'] })).toThrow(
      'no link has a query parameter named u'
    );
  });

  test('should refuse keep selectors that match nothing', () => {
    expect(() => condensed('<p></p>', { keep: ['.missing'] })).toThrow('nothing matches .missing');
  });
});
