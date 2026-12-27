import { find, setHtml, setSettings, stubPageGlobal, tick } from '@ta-x-test';
import { rootClass } from '@ta-x-ui';

import staffStyles from '../../styles';
import attributes from '../attributes';

import content from './charcoal/content.scss';
import skin from './charcoal/skin.scss';
import { themeEditorDocument, themeEditorEarly } from './editor-theme';

describe('staff/walkthrough/edit-walkthrough-page/tinymce/editor-theme', () => {
  const addStyle = vi.fn();
  const bodyTheme = (): string | null => document.body.getAttribute(attributes.theme);

  beforeEach(() => {
    stubPageGlobal('GM_addStyle', addStyle);
    addStyle.mockReset();
    // The site's page, which carries its theme (dark here)
    setHtml('@ta-x-test-views/home-page/header-signed-in.html');
    setSettings({ 'staff.walkthrough.editWalkthroughPage.tinymceTheme': null });
  });

  test("should add the skin and follow the site's theme before the editor is there", async () => {
    await themeEditorEarly();

    expect(addStyle).toHaveBeenCalledExactlyOnceWith(skin);
    expect(document.querySelector('.mce-tinymce')).toBeNull();
    expect(bodyTheme()).toBe('dark');
  });

  test("should use the theme saved from the editor's toggle over the site's", async () => {
    setSettings({ 'staff.walkthrough.editWalkthroughPage.tinymceTheme': '' });

    await themeEditorEarly();

    expect(bodyTheme()).toBe('');
  });

  test('should leave a theme the editor has already been given alone', async () => {
    document.body.setAttribute(attributes.theme, '');

    await themeEditorEarly();
    await tick();

    expect(bodyTheme()).toBe('');
  });

  // On the buttons' and fields' #4c5761, the icons' grey would leave text under 4.5:1: the menus' #ddd is over it
  test('should give the dark theme toolbar button labels and field text the menus own light grey', () => {
    // A dark-theme rule's declarations, by the end of its selector, as lightningcss writes it
    const dark = (selector: string): string =>
      skin
        .split('}')
        .find((rule) => rule.includes(`[data-ta-x-theme=dark] ${selector}{`))
        ?.split('{')[1] ?? '';

    expect(dark('.mce-panel .mce-btn button')).toContain('color:#ddd');
    expect(dark('input')).toContain('color:#ddd');
  });
});

describe('staff/walkthrough/edit-walkthrough-page/tinymce/editor-theme themeEditorDocument', () => {
  // TinyMCE's iframe, holding the editor's document (its body is #tinymce). happy-dom doesn't load iframes, so a
  // document of its own stands in (the iframe stays off the page, where happy-dom would try to load it)
  const editorIframe = (): HTMLIFrameElement => {
    const iframe = document.createElement('iframe');
    const editorDocument = document.implementation.createHTMLDocument('');
    editorDocument.body.id = 'tinymce';
    Object.defineProperty(iframe, 'contentDocument', { value: editorDocument });

    return iframe;
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/home-page/header-signed-in.html');
    setSettings({ 'staff.walkthrough.editWalkthroughPage.tinymceTheme': null });
  });

  test("should give the editor's own document our styles and the site's theme, before it has loaded", async () => {
    const iframe = editorIframe();

    await themeEditorDocument({ iframe, loaded: new Promise(() => undefined) });

    expect(find('#ta-x-dark-tinymce-style', iframe.contentDocument).innerHTML).toBe(content);
    const body = find('#tinymce', iframe.contentDocument);
    expect([...body.classList]).toEqual([rootClass, staffStyles.staff]);
    expect(body.getAttribute(attributes.tinymceTheme)).toBe('dark');
  });

  test("should use the theme saved from the editor's toggle over the site's", async () => {
    setSettings({ 'staff.walkthrough.editWalkthroughPage.tinymceTheme': '' });
    const iframe = editorIframe();

    await themeEditorDocument({ iframe, loaded: Promise.resolve() });

    expect(find('#tinymce', iframe.contentDocument).getAttribute(attributes.tinymceTheme)).toBe('');
  });

  test('should finish without an editor, or without its document', async () => {
    const iframe = document.createElement('iframe');
    const theming = themeEditorDocument({ iframe, loaded: Promise.resolve() });
    iframe.dispatchEvent(new Event('load'));

    await expect(theming).resolves.toBeUndefined();
    await expect(themeEditorDocument(null)).resolves.toBeUndefined();
  });
});
