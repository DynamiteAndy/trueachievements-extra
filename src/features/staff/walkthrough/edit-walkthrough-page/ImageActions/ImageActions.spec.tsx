import { click, elementOf, find, mountForTest, setHtml } from '@ta-x-test';

import styles from '../styles';

import { ImageActions } from './ImageActions';

describe('ImageActions', () => {
  const box = (): Element => find('#iv132809');
  const labels = (): string[] =>
    [...box().querySelectorAll('button')].map((button) => button.getAttribute('aria-label') ?? '');

  beforeEach(() => {
    setHtml('@ta-x-test-views/staff-edit-walkthrough-page/asdivine-dios-edit-page.html');
  });

  test("should render Insert with caption alone, with the site's icon, when there's no delete", () => {
    const root = mountForTest(<ImageActions name="Credits" onInsertWithCaption={vi.fn()} />, box());

    expect(elementOf(root)).toHaveExactClasses([styles.improvedImageSelectorActions]);
    expect(labels()).toEqual(['Insert Credits with caption']);
    expect(find('button img', box()).getAttribute('src')).toBe('/images/icons/inchat.png');
  });

  test('should render Delete image after it, with its icon, when there is a delete', () => {
    mountForTest(<ImageActions name="Credits" onInsertWithCaption={vi.fn()} onDelete={vi.fn()} />, box());

    expect(labels()).toEqual(['Insert Credits with caption', 'Delete Credits']);
    expect(find('button[title="Delete image"] img', box()).getAttribute('src')).toBe('/images/icons/cancel.png');
  });

  test('should call each button its own action, as a button that submits nothing', () => {
    const insert = vi.fn();
    const remove = vi.fn();
    mountForTest(<ImageActions name="Credits" onInsertWithCaption={insert} onDelete={remove} />, box());

    click(find('button[title="Insert with caption"]', box()));
    expect(insert).toHaveBeenCalledOnce();
    expect(remove).not.toHaveBeenCalled();

    click(find('button[title="Delete image"]', box()));
    expect(remove).toHaveBeenCalledOnce();
    expect([...box().querySelectorAll('button')].map((button) => button.type)).toEqual(['button', 'button']);
  });

  test('should grey out both buttons while its delete is under way, ignoring a click on either', () => {
    const insert = vi.fn();
    const remove = vi.fn();
    mountForTest(<ImageActions name="Credits" onInsertWithCaption={insert} onDelete={remove} deleting />, box());

    for (const title of ['Insert with caption', 'Delete image']) {
      const button = find(`button[title="${title}"]`, box());
      expect(button.getAttribute('aria-disabled')).toBe('true');
      click(button);
    }
    expect(insert).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  test('should leave both buttons enabled while no delete is under way', () => {
    mountForTest(<ImageActions name="Credits" onInsertWithCaption={vi.fn()} onDelete={vi.fn()} />, box());

    expect([...box().querySelectorAll('button')].map((button) => button.hasAttribute('aria-disabled'))).toEqual([
      false,
      false
    ]);
  });
});
