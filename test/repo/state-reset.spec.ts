// Every spec starts with empty storage and settings at their defaults, without importing @ta-x-test (the reset is in
// test/mocks, which vitest.config.mts loads for every spec). The tests run in order: the first leaves values behind,
// the second checks none of them carried over.
import { settings } from '@ta-x-storage';

import { pickedGuides } from '../../src/features/game/extra-guides/picked-guides';
import { setHtml, testStylesAttribute } from '../support/document';
import { stubPageGlobal } from '../support/globals';

describe('state reset between tests', { shuffle: false }, () => {
  const stickyHeader = settings.allPages.stickyHeader.enabled;

  test('leaves a Tampermonkey value, a setting and a session value behind', () => {
    GM_setValue('ta-x-reset-check', 'left behind');
    GM_setValue('allPages.stickyHeader.enabled', true);
    sessionStorage.setItem('ta-x-reset-check', 'left behind');

    expect(GM_getValue('ta-x-reset-check')).toBe('left behind');
    expect(stickyHeader.peek()).toBe(true);
  });

  test('starts the next test without any of them', () => {
    expect(GM_getValue('ta-x-reset-check')).toBeUndefined();
    expect(localStorage.length).toBe(0);
    expect(stickyHeader.peek()).toBe(false);
    expect(sessionStorage.getItem('ta-x-reset-check')).toBeNull();
  });
});

// The guides picked for achievements are a signal read from storage once, at import, so emptying storage leaves it
describe('the guide picks a test leaves', { shuffle: false }, () => {
  test('are in the signal while it runs', () => {
    pickedGuides.value = { 'https://www.xboxachievements.com/game/g-force/guide/': { 'Combat Veteran': { 34853: 1 } } };

    expect(Object.keys(pickedGuides.value)).toHaveLength(1);
  });

  test('are gone from the next', () => {
    expect(pickedGuides.value).toEqual({});
  });
});

// setHtml always sets the page's address, so a test that gives none doesn't run at the one the test before it set
describe('the page address setHtml leaves', { shuffle: false }, () => {
  test('is the one it was given', () => {
    setHtml('@ta-x-test-views/empty.html', { url: 'https://www.trueachievements.com/game/BLUD/achievements' });

    expect(window.location.href).toBe('https://www.trueachievements.com/game/BLUD/achievements');
  });

  test("is the test page's own when it's given none", () => {
    setHtml('@ta-x-test-views/empty.html');

    expect(window.location.href).toBe('http://localhost:3000/');
  });
});

// setHtml's `styles` puts the site's CSS and ours in <head>, which spec files share: the setup takes them off
describe("the sheets setHtml's styles adds", { shuffle: false }, () => {
  const sheets = (): number => document.head.querySelectorAll(`[${testStylesAttribute}]`).length;

  test('are on the page while its test runs', () => {
    setHtml('@ta-x-test-views/game-reviews/adventure-time-official-review-only.html', { styles: true });

    expect(sheets()).toBe(2);
  });

  test('are gone before the next test starts', () => {
    expect(sheets()).toBe(0);
  });
});

// A stylesheet a test adds itself, or one in a page it wrote whole, would style the pages of every later spec file: its
// rules read as the site's, its root font size setting what a rem is
describe('a stylesheet a test leaves in <head>', { shuffle: false }, () => {
  const rootFontSize = (): string => getComputedStyle(document.documentElement).fontSize;

  test('styles the page while its test runs', () => {
    document.head.innerHTML = '<style>html { font-size: 10px; }</style>';

    expect(document.styleSheets).toHaveLength(1);
    expect(rootFontSize()).toBe('10px');
  });

  test('is gone before the next test starts', () => {
    expect(document.head.children).toHaveLength(0);
    expect(document.styleSheets).toHaveLength(0);
    expect(rootFontSize()).toBe('16px');
  });
});

// Tests that load no page of their own still read these: a feature's class on <body>, a check on the address
describe('the address and the marks on <html> and <body> a test leaves', { shuffle: false }, () => {
  const marks = (): string[] =>
    [document.documentElement, document.body].flatMap((element) => [...element.attributes].map(({ name }) => name));

  test('are there while it runs', () => {
    window.location.href = 'https://www.trueachievements.com/game/BLUD/achievements';
    document.documentElement.style.setProperty('--ta-x-reset-check', '1px');
    document.body.className = 'ta-x-reset-check';

    expect(marks()).toEqual(['style', 'class']);
  });

  test('are gone from the next', () => {
    expect(marks()).toEqual([]);
    expect(window.location.href).toBe('http://localhost:3000/');
  });
});

describe('a page global a test stubs', { shuffle: false }, () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'confirm');

  test('is the stub while it runs, one the page has or not', () => {
    stubPageGlobal('confirm', 'an earlier stub');
    stubPageGlobal('confirm', 'stub');
    stubPageGlobal('taXResetCheck', 'stub');

    expect([Reflect.get(globalThis, 'confirm'), Reflect.get(globalThis, 'taXResetCheck')]).toEqual(['stub', 'stub']);
  });

  test('is as it was for the next', () => {
    expect(before).toBeDefined();
    expect(Object.getOwnPropertyDescriptor(globalThis, 'confirm')).toEqual(before);
    expect('taXResetCheck' in globalThis).toBe(false);
  });
});
