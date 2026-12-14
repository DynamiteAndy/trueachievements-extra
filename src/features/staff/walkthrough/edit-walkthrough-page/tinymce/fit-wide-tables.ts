import { resizeObserver } from '@ta-x-page';

import { editorBodyReady } from './editor-loaded';

import type { Editor } from './editor-loaded';

export const styleId = 'ta-x-fit-wide-tables';

// The table by its place in the document, as marking it would put the mark in the walkthrough's saved markup
const selectorFor = (table: Element, body: HTMLElement): string => {
  const steps: string[] = [];
  for (let element = table; element !== body && element.parentElement; element = element.parentElement) {
    steps.unshift(`:nth-child(${[...element.parentElement.children].indexOf(element) + 1})`);
  }

  return ['#tinymce', ...steps].join(' > ');
};

// Wraps long image URLs in the tables too wide for the editor, which would otherwise scroll sideways. Only those tables,
// as cells that can break anywhere also split short words beside long text. The minimum width keeps those words whole,
// where there's room for it. It's all in a stylesheet in the editor's <head>, which isn't saved. The function returned
// stops it
export const fitWideTables = async (editor: Editor | null): Promise<(() => void) | undefined> => {
  const body = editor && (await editorBodyReady(editor.iframe));
  if (!body) {
    return undefined;
  }

  const { documentElement, head } = body.ownerDocument;
  const style = body.ownerDocument.createElement('style');
  style.id = styleId;
  (head ?? documentElement).appendChild(style);

  const tooWide = (tables: Iterable<Element>): Element[] =>
    [...tables].filter(
      (table) => table.getBoundingClientRect().right + documentElement.scrollLeft > documentElement.clientWidth
    );
  const cellsOf = (tables: Element[]): string =>
    tables.map((table) => `${selectorFor(table, body)} :is(td, th)`).join(',');

  const wrapWideTables = (): void => {
    // Measured without our rules, so a table that has come to fit goes back to normal
    if (style.textContent) {
      style.textContent = '';
    }

    const wide = tooWide(body.querySelectorAll('table'));
    if (wide.length === 0) {
      return;
    }

    style.textContent = `${cellsOf(wide)}{overflow-wrap:anywhere;min-width:8em}`;

    // In a narrow window the minimum widths alone can be wider than the editor
    const stillWide = tooWide(wide);
    if (stillWide.length > 0) {
      style.textContent += `${cellsOf(stillWide)}{min-width:0}`;
    }
  };

  // Measuring without our rules changes the page's height for a moment, and the browser moves the scroll position with it
  const fit = (): void => {
    const { scrollTop } = documentElement;
    wrapWideTables();
    documentElement.scrollTop = scrollTop;
  };

  // Our own rules can change the body's height, which measures once more and comes to the same rules.
  // An edit can widen a table without resizing the body, and the window or a loading stylesheet can resize it without an
  // edit. Typing outside a table can't change one's width, so it isn't measured, which a long walkthrough would feel
  const edits = new MutationObserver((records) => {
    if (records.some(({ target, type }) => type !== 'characterData' || target.parentElement?.closest('table'))) {
      fit();
    }
  });
  edits.observe(body, { childList: true, characterData: true, subtree: true });
  // A frame later, as resizing the body while its resize is still being reported logs a ResizeObserver loop error
  let frame = 0;
  const stopResizes = resizeObserver.observe(body, () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  });
  fit();

  return () => {
    edits.disconnect();
    stopResizes();
    cancelAnimationFrame(frame);
    style.remove();
  };
};
