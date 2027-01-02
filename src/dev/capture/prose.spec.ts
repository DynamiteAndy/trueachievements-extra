import { find } from '@ta-x-test';

import { loremProse, loremText } from './prose';

describe('dev/capture/prose', () => {
  const parsed = (html: string): Document => new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const lengths = (text: string): number[] => text.split(/\s+/).map((word) => Array.from(word).length);

  describe('loremText', () => {
    test('should give each word lorem ipsum of the same length, keeping spaces and punctuation', () => {
      const text = 'The boss is easy, honestly! Use the controller method.';
      const lorem = loremText(text);

      expect(lorem).not.toBe(text);
      expect(lengths(lorem)).toEqual(lengths(text));
      expect(lorem.replace(/\p{L}/gu, '')).toBe(text.replace(/\p{L}/gu, ''));
      const before = text.split(' ');
      expect(lorem.split(' ').every((word, index) => word !== before[index])).toBe(true);
    });

    test("should keep a word's case: capitalised, all capitals or lower", () => {
      const [first, shout, plain] = loremText('Boss BOSS boss').split(' ');

      expect(first).toMatch(/^\p{Lu}\p{Ll}+$/u);
      expect(shout).toMatch(/^\p{Lu}+$/u);
      expect(plain).toMatch(/^\p{Ll}+$/u);
    });

    test('should keep numbers and words holding a digit', () => {
      expect(loremText('Scored 8/10 after 80 hours on GTA6, 2nd try')).toMatch(
        /^\S+ 8\/10 \S+ 80 \S+ \S+ GTA6, 2nd \S+$/u
      );
    });

    test('should give the same word the same stand-in, whatever its case', () => {
      const word = loremText('glitch');

      expect(loremText('glitch Glitch glitch')).toBe(`${word} ${word.charAt(0).toUpperCase()}${word.slice(1)} ${word}`);
    });

    test('should take a word with an apostrophe, or longer than any lorem word, as a whole', () => {
      const text = "don't incomprehensibilities I";

      expect(lengths(loremText(text))).toEqual(lengths(text));
      expect(loremText(text)).toMatch(/^\p{Ll}{5} \p{Ll}{21} \p{Lu}$/u);
    });

    test('should change nothing on a second run: lorem words and single letters stay', () => {
      const once = loremText("I don't think the incomprehensibilities of A Boss matter, OK?");

      expect(loremText(once)).toBe(once);
      expect(once).toMatch(/^I \S+ \S+ \S+ \S+ \S+ A /);
    });

    test('should change nothing on a second run for a word longer than any lorem word, wherever its stand-in starts', () => {
      const long = Array.from({ length: 300 }, (_, index) => `${'q'.repeat(14 + (index % 20))}${index.toString(36)}`)
        .map((word) => word.replace(/\d/g, 'z'))
        .join(' ');
      const once = loremText(long);

      expect(loremText(once)).toBe(once);
      expect(once.split(' ').map((word) => word.length)).toEqual(long.split(' ').map((word) => word.length));
    });

    test('should keep a mis-encoded quote whole, so the review reader can still put it back', () => {
      expect(loremText('itâ€™s â€œgreatâ€')).toMatch(/^\p{Ll}{2}â€™s â€œ\p{Ll}{5}â€$/u);
    });

    test('should leave emoji and other symbols alone', () => {
      expect(loremText('🎉 — :) …')).toBe('🎉 — :) …');
    });
  });

  describe('loremProse', () => {
    test("should replace a post's words, keeping its markup, links and numbers", () => {
      const copy = parsed(
        '<ul class="posts"><li><article><div class="body">Get <b>Inside the Converter</b> in ' +
          '<a href="/a1/x">Chapter One</a> first.<br>Took 20 minutes.</div></article></li></ul>'
      );

      expect(loremProse(copy)).toHaveLength(1);
      const body = find('.body', copy);
      expect(body.querySelector('b')).not.toBeNull();
      expect(body.querySelector('br')).not.toBeNull();
      expect(find('a', body).textContent).toBe('Chapter One');
      expect(body.textContent).toContain('20');
      expect(body.textContent).not.toMatch(/Inside|Converter|first|minutes/);
    });

    test("should keep a comment's author line and a review's rating", () => {
      const copy = parsed(
        '<div class="sub-comments"><div id="c1"><span class="subcommentinfo">Gamer 2 on 1 May</span>Great tip</div>' +
          '</div><div class="list__descr">Good game<div class="icon-rating">Rated well</div></div>'
      );

      expect(loremProse(copy)).toHaveLength(2);
      expect(find('.subcommentinfo', copy).textContent).toBe('Gamer 2 on 1 May');
      expect(find('.icon-rating', copy).textContent).toBe('Rated well');
      expect(copy.body.textContent).not.toMatch(/Great|tip|Good|game/);
    });

    test("should replace the side column's Official Site Review, keeping its title, score and link", () => {
      const copy = parsed(
        '<aside><section class="red news"><div>Official Site Review</div><article>Worth every minute.' +
          '<div class="review-score"><svg><text>10 / 10</text></svg></div>' +
          '<a href="/news/x" class="base-button">Read full review</a></article></section></aside>'
      );

      expect(loremProse(copy)).toHaveLength(1);
      expect(find('section > div', copy).textContent).toBe('Official Site Review');
      expect(find('text', copy).textContent).toBe('10 / 10');
      expect(find('a', copy).textContent).toBe('Read full review');
      expect(find('article', copy).textContent).not.toMatch(/Worth|every|minute/);
    });

    test("should replace a news article's comments", () => {
      const copy = parsed('<div class="thread-simple"><div class="messages"><div class="con">Bought it already</div>');

      expect(loremProse(copy)).toHaveLength(1);
      expect(find('.con', copy).textContent).not.toMatch(/Bought|already/);
    });

    test("should replace a sale article's intro, keeping its region selector, headings and tables", () => {
      const copy = parsed(
        '<article class="newsitem"><section class="sale">With over 4,000 discounts<br>see the ' +
          '<a href="/news/b">bundles</a> too.<div class="region-selector">Show prices for:</div>' +
          '<h2>Xbox Series X|S Games</h2><h3>Racing</h3><div class="tab-w"><table><tr><td>Forza Horizon</td>' +
          '</tr></table></div>Not tempted?</section></article>'
      );

      expect(loremProse(copy)).toHaveLength(1);
      const section = find('section', copy);
      expect([
        find('.region-selector', section).textContent,
        find('h2', section).textContent,
        find('h3', section).textContent,
        find('td', section).textContent,
        find('a', section).textContent
      ]).toEqual(['Show prices for:', 'Xbox Series X|S Games', 'Racing', 'Forza Horizon', 'bundles']);
      expect(section.textContent).toContain('4,000');
      expect(section.textContent).not.toMatch(/With|discounts|tempted/);
    });

    test("should replace a Gamertag Nation member's review, keeping its reviewer's link", () => {
      const copy = parsed(
        '<div class="review-user"><a href="member/x">Some Name</a></div>' +
          '<p class="review-body">One amazing shooter, play it</p>'
      );

      expect(loremProse(copy)).toHaveLength(1);
      expect(find('.review-user a', copy).textContent).toBe('Some Name');
      expect(find('.review-body', copy).textContent).not.toMatch(/amazing|shooter|play/);
    });

    test("should leave the site's own text alone: headings, labels, achievement descriptions", () => {
      const html =
        '<h1 class="pagetitle">Inside the Converter achievement</h1><p>Jump inside the converter</p>' +
        '<div class="walkthroughpage"><div class="disclaimer">Find anything wrong?</div></div>';
      const copy = parsed(html);

      loremProse(copy);
      expect(copy.body.innerHTML).toBe(html);
    });

    test.each([
      ['a walkthrough page', '<div class="walkthroughpage"><p>Head left first</p></div>'],
      ['a news article', '<article class="newsitem"><header><p>Head left first</p></header></article>'],
      ['a review', '<article class="newsitem"><section class="game-review"><p>Head left first</p></section></article>'],
      ['an XboxAchievements or PlaystationTrophies guide', '<div class="text_res">Head left first</div>'],
      ['a review score box', '<div class="progress-listing__descr">Head left first</div>'],
      ['a review side box', '<div class="widget__descr">Head left first</div>'],
      ['a PSNProfiles guide', '<div class="fr-view">Head left first</div>'],
      ['a Gamertag Nation guide', '<div class="user-feed-addon">Head left first</div>']
    ])('should replace the writing in %s', (_, html) => {
      const copy = parsed(html);

      expect(loremProse(copy)).toHaveLength(1);
      expect(copy.body.textContent).not.toMatch(/Head|left|first/);
      expect(lengths(copy.body.textContent.trim())).toEqual([4, 4, 5]);
    });

    test("should leave the walkthrough team's own posts alone, which features read", () => {
      const html =
        '<ul class="posts"><li><article><div class="body">Please use this thread to discuss the Thor walkthrough.' +
        '</div></article></li></ul>';
      const copy = parsed(html);

      expect(loremProse(copy)).toHaveLength(0);
      expect(copy.body.innerHTML).toBe(html);
    });

    test("should keep the site's parts inside writing: links, buttons, a walkthrough page's links and lock, an achievement's panel, a Gamertag Nation guide's Updated line", () => {
      const kept = [
        '<a href="/a1/x">Chapter One</a>',
        '<button>Show</button>',
        '<div class="walkthroughpagelinks">Next page</div>',
        '<div class="walkthroughlocked">Locked page</div>',
        '<div class="ach-panel"><a class="title" href="/a2/y">First Steps</a><p>Try out the controls</p>' +
          '<span class="lock"> Locked</span></div>'
      ].join('');
      const copy = parsed(
        `<div class="walkthroughpage">Head left first${kept}</div>` +
          '<div class="user-feed-addon"><em class="text-muted">Updated 01-27-2017 08:19 PM</em>Head left first</div>'
      );

      loremProse(copy);
      expect(find('.walkthroughpage', copy).innerHTML).toContain(kept);
      expect(find('em', copy).textContent).toBe('Updated 01-27-2017 08:19 PM');
      expect(copy.body.textContent).not.toMatch(/Head|left|first/);
    });

    test('should replace the headings people wrote, bar a review\'s "Summary"', () => {
      const copy = parsed(
        '<article class="newsitem"><section class="game-review"><h3>Soundtrack is good</h3><p>Loud</p>' +
          '<h2>Summary</h2><p>Worth it</p></section></article>'
      );

      loremProse(copy);
      expect(find('h3', copy).textContent).not.toMatch(/Soundtrack|good/);
      expect(find('h2', copy).textContent).toBe('Summary');
    });

    test("should keep the site's placeholder on a page nobody edited, and still replace its staff-named heading", () => {
      const copy = parsed(
        '<div class="walkthroughpage"><h2 class="block">2. Hello World</h2><p>This page is awaiting editing</p></div>'
      );

      expect(loremProse(copy)).toHaveLength(1);
      expect(find('p', copy).textContent).toBe('This page is awaiting editing');
      expect(find('h2', copy).textContent).toMatch(/^2\. (?!Hello)\p{Lu}\p{Ll}{4} (?!World)\p{Lu}\p{Ll}{4}$/u);
    });

    test('should count a passage inside another once', () => {
      const copy = parsed(
        '<article class="newsitem"><section class="game-review"><div class="quote">Fun</div></section></article>'
      );

      expect(loremProse(copy)).toHaveLength(1);
    });
  });
});
