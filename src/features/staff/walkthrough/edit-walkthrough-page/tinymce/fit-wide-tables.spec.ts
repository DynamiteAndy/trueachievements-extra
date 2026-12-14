import { find, stubResizeObserver, tick } from '@ta-x-test';

import { fitWideTables, styleId } from './fit-wide-tables';

describe('staff/walkthrough/edit-walkthrough-page/tinymce/fit-wide-tables', () => {
  // happy-dom has no layout: the editor is 1000px wide, and each table as wide as its data-width, or its
  // data-wrapped once our rules are in
  const setUp = (html: string) => {
    const iframe = document.createElement('iframe');
    const editorDocument = document.implementation.createHTMLDocument('');
    const { body, documentElement } = editorDocument;
    body.id = 'tinymce';
    body.innerHTML = html;
    Object.defineProperty(iframe, 'contentDocument', { value: editorDocument });
    Object.defineProperty(documentElement, 'clientWidth', { value: 1000 });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const wrapped = Boolean(editorDocument.querySelector(`#${styleId}`)?.textContent);

      return { right: Number(wrapped ? this.dataset.wrapped : this.dataset.width) } as DOMRect;
    });

    return {
      body,
      editor: { iframe, loaded: Promise.resolve() },
      css: (): string => find(`#${styleId}`, editorDocument).textContent ?? ''
    };
  };

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  const table = (width: number, wrapped = 1000): string =>
    `<table data-width="${width}" data-wrapped="${wrapped}"><tbody><tr><td>a</td></tr></tbody></table>`;

  test('should wrap the cells of only the tables wider than the editor, leaving the markup alone', async () => {
    stubResizeObserver();
    const html = `${table(1000)}<div><p>text</p>${table(1001)}</div>`;
    const { body, css, editor } = setUp(html);

    await fitWideTables(editor);

    expect(css()).toBe('#tinymce > :nth-child(2) > :nth-child(2) :is(td, th){overflow-wrap:anywhere;min-width:8em}');
    expect(body.innerHTML).toBe(html);
  });

  test('should drop the minimum width only from tables still too wide with it, as in a narrow window', async () => {
    stubResizeObserver();
    const { css, editor } = setUp(`${table(1001)}${table(1001, 1001)}`);

    await fitWideTables(editor);

    expect(css()).toBe(
      '#tinymce > :nth-child(1) :is(td, th),#tinymce > :nth-child(2) :is(td, th)' +
        '{overflow-wrap:anywhere;min-width:8em}#tinymce > :nth-child(2) :is(td, th){min-width:0}'
    );
  });

  test('should wrap a table too wide for the editor when scrolling sideways makes it look as if it fits', async () => {
    stubResizeObserver();
    // Its right edge is at 1001, seen at 801 after scrolling 200
    const { body, css, editor } = setUp(table(801));
    body.ownerDocument.documentElement.scrollLeft = 200;

    await fitWideTables(editor);

    expect(css()).toContain('#tinymce > :nth-child(1) :is(td, th)');
  });

  test('should measure again after an edit', async () => {
    stubResizeObserver();
    const { body, css, editor } = setUp(table(1001));
    await fitWideTables(editor);

    body.prepend(document.createElement('p'));
    await tick();

    expect(css()).toContain('#tinymce > :nth-child(2) :is(td, th)');
  });

  test('should wrap a table that typing in one of its cells makes too wide', async () => {
    stubResizeObserver();
    const { body, css, editor } = setUp(table(1000));
    await fitWideTables(editor);
    const before = css();

    find('table', body).dataset.width = '1001';
    (find('td', body).firstChild as Text).data = 'https://www.trueachievements.com/customimages/1.jpg';
    await tick();

    expect(before).toBe('');
    expect(css()).toContain('#tinymce > :nth-child(1) :is(td, th)');
  });

  test('should not measure for typing outside a table', async () => {
    stubResizeObserver();
    const { body, editor } = setUp(`<p>text</p>${table(1001)}`);
    await fitWideTables(editor);
    const findTables = vi.spyOn(body, 'querySelectorAll');

    (find('p', body).firstChild as Text).data = 'more text';
    await tick();

    expect(findTables).not.toHaveBeenCalled();
  });

  test('should measure for an edit in a table made together with one outside it', async () => {
    stubResizeObserver();
    const { body, css, editor } = setUp(`<p>text</p>${table(1000)}`);
    await fitWideTables(editor);

    find('table', body).dataset.width = '1001';
    (find('p', body).firstChild as Text).data = 'more text';
    (find('td', body).firstChild as Text).data = 'https://www.trueachievements.com/customimages/1.jpg';
    await tick();

    expect(css()).toContain('#tinymce > :nth-child(2) :is(td, th)');
  });

  test('should put a table back to normal once it fits, a frame after the resize', async () => {
    const { resize } = stubResizeObserver();
    const { body, css, editor } = setUp(table(1001));
    await fitWideTables(editor);
    const before = css();

    find('table', body).dataset.width = '900';
    resize(body);

    expect(before).not.toBe('');
    expect(css()).toBe(before);

    await nextFrame();

    expect(css()).toBe('');
  });

  test('should not measure after being stopped while waiting for the frame', async () => {
    const { resize } = stubResizeObserver();
    const { body, editor } = setUp(table(1001));
    const stop = await fitWideTables(editor);
    const findTables = vi.spyOn(body, 'querySelectorAll');

    resize(body);
    stop?.();
    await nextFrame();

    expect(findTables).not.toHaveBeenCalled();
  });

  test('should keep the scroll position the browser moves while measuring', async () => {
    const { resize } = stubResizeObserver();
    const { body, css, editor } = setUp(table(1001));
    const { documentElement } = body.ownerDocument;
    await fitWideTables(editor);
    documentElement.scrollTop = 500;
    vi.spyOn(find('table', body), 'getBoundingClientRect').mockImplementation(() => {
      documentElement.scrollTop = 100;

      return { right: css() ? 1000 : 1001 } as DOMRect;
    });

    resize(body);
    await nextFrame();

    expect(documentElement.scrollTop).toBe(500);
  });

  test('should stop following the editor and take its style away', async () => {
    const { follows } = stubResizeObserver();
    const { body, editor } = setUp(table(1001));

    const stop = await fitWideTables(editor);
    stop?.();
    const findTables = vi.spyOn(body, 'querySelectorAll');
    body.prepend(document.createElement('p'));
    await tick();

    expect(findTables).not.toHaveBeenCalled();
    expect(follows(body)).toBe(false);
    expect(editor.iframe.contentDocument?.querySelector(`#${styleId}`)).toBeNull();
  });

  test('should do nothing without an editor', async () => {
    await expect(fitWideTables(null)).resolves.toBeUndefined();
  });
});
