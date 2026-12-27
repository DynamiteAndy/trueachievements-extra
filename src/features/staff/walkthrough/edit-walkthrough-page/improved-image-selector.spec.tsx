import * as taxFetch from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import * as taxPage from '@ta-x-page';
import { settings } from '@ta-x-storage';
import {
  click,
  expectAppliesLive,
  find,
  pressKey,
  readFixture,
  readFixtureDocument,
  required,
  setHtml,
  setSettings,
  tick,
  useFakeTimers
} from '@ta-x-test';
import * as taxUi from '@ta-x-ui';
import { act } from 'preact/test-utils';

import { improveImageSelector } from './improved-image-selector';
import { thumbnailRetryMs } from './retry-thumbnails';
import styles from './styles';

describe('staff/walkthrough/edit-walkthrough-page/improved-image-selector', () => {
  const imageViewer = (): HTMLElement | null => document.querySelector('#oWalkthroughImageViewer');
  const header = (): HTMLElement | null => document.querySelector(`.${styles.improvedImageSelectorContainer}`);
  const titles = (): string[] =>
    [...document.querySelectorAll(`.${styles.improvedImageSelectorImageTitle}`)].map((title) => title.textContent);

  const enable = (): void => {
    setSettings({ 'staff.walkthrough.editWalkthroughPage.improvedImageSelector': true });
  };

  // Runs the feature, stopping it when the test ends: left mounted, its document click and window blur listeners would
  // fire in later tests. Its waits settle in a later task, and act runs the selector's effects (its thumbnails' error
  // listeners), which Preact leaves till after a frame
  const run = async (): Promise<() => void> => {
    const stop = improveImageSelector();
    onTestFinished(stop);
    await act(() => tick());
    return stop;
  };

  // The site's upload window, which the selector reads for the images the gamer may delete, and a delete's answer:
  // the window again, without the posted image unless the site `refuses`. With `bothOwn`, the gamer's other upload,
  // 181801, is listed as theirs too, so both Area 86 images can be deleted
  const uploadWindow = ({ refuses = false, bothOwn = false } = {}) =>
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async (_url, options) => {
      const captured = readFixture('@ta-x-test-views/staff-edit-walkthrough-page/image-handler.html');
      const box = (id: string): string => `<div class="ivimage" id="iv${id}">`;
      const page = bothOwn
        ? captured.replace(box('181800'), `${box('181801')}<a href="#" title="Delete image"></a></div>${box('181800')}`)
        : captured;
      const posted = options?.body instanceof FormData ? [...options.body.values()].map(String) : [];
      const deleted = ['181800', '181801'].find((id) => posted.includes(id));
      return new Response(
        options?.method === 'POST' && !refuses && deleted ? page.replace(box(deleted), '<div>') : page
      );
    });

  // The Area 86 images (an upload of the gamer's own, 181800, among them), with the Add images link the site writes for
  // its game: the capture's is emptied
  const area86 = (): void => {
    setHtml('@ta-x-test-views/staff-edit-walkthrough-page/image-viewer-apostrophe.html');
    find('.addimages a').setAttribute(
      'href',
      "javascript:LaunchChild('/multiimagehandler.aspx?relatedtype=Game&relatedid=8836&popup=1&imagetype=Walkthrough','ImageUpload',1000,640)"
    );
  };

  // The site opens the selector from the editor's Add Image button; the upload window is read on its first opening
  const open = (): void => {
    required(imageViewer()).style.display = 'block';
  };

  // Each image's buttons, by their labels, once the upload window has answered
  const buttonsOf = (imageId: string): string[] =>
    [...document.querySelectorAll(`#iv${imageId} .${styles.improvedImageSelectorActions} button`)].map(
      (button) => button.getAttribute('aria-label') ?? ''
    );

  // A page global the test environment lacks (the browser's confirm, the site's tinymce), taken away again after the
  // test: unstubGlobals would also undo the setup's Tampermonkey stubs (vitest.config.mts)
  const stubPageGlobal = (name: 'confirm' | 'tinymce', value: unknown): void => {
    vi.stubGlobal(name, value);
    onTestFinished(() => {
      Reflect.deleteProperty(globalThis, name);
    });
  };

  beforeEach(() => {
    setHtml('@ta-x-test-views/staff-edit-walkthrough-page/asdivine-dios-edit-page.html');
    uploadWindow();
  });

  test('should not change anything if the image viewer does not load', async () => {
    enable();
    vi.spyOn(taxPage, 'waitForElement').mockResolvedValueOnce(null);

    await run();

    expect(header()).toBeNull();
    expect(titles()).toEqual([]);
  });

  test('should mark the image viewer', async () => {
    enable();

    await run();

    expect(required(imageViewer()).classList).toContain(styles.improvedImageSelector);
  });

  test('should give the site its own id back once turned off', async () => {
    enable();
    const container = required(imageViewer());
    container.id = ' oWalkthroughImageViewer';
    await run();
    expect(container.id).toBe('oWalkthroughImageViewer');
    expect(container.contains(header())).toBe(true);

    settings.staff.walkthrough.editWalkthroughPage.improvedImageSelector.value = false;
    // An async apply's undo runs once its promise settles
    await tick();

    expect(container.id).toBe(' oWalkthroughImageViewer');
  });

  test('should add a sticky header holding the walkthrough name and add images link', async () => {
    enable();

    await run();

    expect(required(imageViewer()).firstElementChild).toBe(header());
    expect(required(required(header()).nextElementSibling).classList).toContain('imageviewer');
    // Its own sticky class, not the sticky header feature's
    expect(required(header())).toHaveExactClasses([styles.improvedImageSelectorContainer]);
    expect([...required(header()).children].map((child) => child.className || child.tagName)).toEqual([
      'itemname',
      'A'
    ]);
    expect(find('.itemname', header()).textContent).toBe('Asdivine Dios');
    expect(find('a', header()).textContent).toBe('Add images');
    expect(find('.addimages').children).toHaveLength(0);
    expect(document.querySelectorAll(`.${styles.improvedImageSelectorContainer}`)).toHaveLength(1);
  });

  test('should add the image name under each image', async () => {
    enable();

    await run();

    // Last in each image's link (what the title looks like is ImageTitle's own spec)
    expect(
      [...document.querySelectorAll('.ivimage a')].map((anchor) => required(anchor.lastElementChild).textContent)
    ).toEqual(['Credits', 'Forgotten Village', 'Granum Mountain - Missing Chest', 'Yggdrasil Parallel']);
  });

  test('should keep an apostrophe in an image name', async () => {
    // The site quotes the name in single quotes ('<name>' uploaded by …), so the name's own apostrophe isn't an end
    setHtml('@ta-x-test-views/staff-edit-walkthrough-page/image-viewer-apostrophe.html');
    enable();

    await run();

    expect(titles()).toEqual(["Inside the Converter's door", 'Image 1']);
  });

  test("should ask again for a thumbnail that fails to load, till it's stopped (when and how often: retry-thumbnails)", async () => {
    enable();
    // Loaded at first, as the test page's thumbnails never load
    const thumbnail = find<HTMLImageElement>('.ivimage a img');
    Object.defineProperty(thumbnail, 'complete', { value: true });
    Object.defineProperty(thumbnail, 'naturalWidth', { value: 142 });
    const stop = await run();
    useFakeTimers();
    const setAttribute = vi.spyOn(thumbnail, 'setAttribute');
    const asks = () => setAttribute.mock.calls.filter(([name]) => name === 'src').length;

    thumbnail.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(thumbnailRetryMs);
    expect(asks()).toBe(1);

    stop();
    // An async apply's undo runs once its promise settles
    await vi.advanceTimersByTimeAsync(0);
    thumbnail.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(thumbnailRetryMs);
    expect(asks()).toBe(1);
  });

  test("should show a title the site didn't write as '<name>' uploaded by … as it is", async () => {
    enable();
    find('.ivimage img').setAttribute('title', 'Credits');

    await run();

    expect(titles()[0]).toBe('Credits');
  });

  test('should hide the open image viewer when clicking elsewhere', async () => {
    enable();

    await run();
    required(imageViewer()).style.display = 'block';
    find('.itemname', required(header())).click();

    expect(required(imageViewer()).style.display).toBe('block');

    // An image, and its name under it
    find<HTMLElement>('.ivimage img').click();
    find<HTMLElement>(`.${styles.improvedImageSelectorImageTitle}`).click();

    expect(required(imageViewer()).style.display).toBe('block');

    find<HTMLElement>('.admin-page').click();

    expect(required(imageViewer()).style.display).toBe('none');
  });

  // Our wrench and TinyMCE's Select all are drawn in SVG
  test('should hide the open image viewer when clicking an icon drawn in SVG', async () => {
    enable();
    await run();
    required(imageViewer()).style.display = 'block';
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    find('.admin-page').append(icon);
    onTestFinished(() => icon.remove());

    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(required(imageViewer()).style.display).toBe('none');
  });

  // From the keyboard: its images are links, so the focus can be in it
  test('should hide the open image viewer on Escape, leaving Escape alone while it is closed', async () => {
    enable();
    await run();

    expect(pressKey(document.body, 'Escape').defaultPrevented).toBe(false);

    required(imageViewer()).style.display = 'block';
    expect(pressKey(find('.ivimage a'), 'Escape').defaultPrevented).toBe(true);
    expect(required(imageViewer()).style.display).toBe('none');
  });

  test('should hide the open image viewer when the focus goes on past it, not while it moves within it', async () => {
    enable();
    await run();
    required(imageViewer()).style.display = 'block';
    const [first, second] = [...document.querySelectorAll<HTMLElement>('.ivimage a')];

    first.focus();
    second.focus();
    expect(required(imageViewer()).style.display).toBe('block');

    // Any control on the page past it (the image viewer's fixture has none of the page's own)
    const outside = document.body.appendChild(document.createElement('button'));
    onTestFinished(() => outside.remove());
    outside.focus();
    expect(required(imageViewer()).style.display).toBe('none');
  });

  test('should hide the open image viewer when the editor takes focus', async () => {
    enable();
    // The site's editor iframe, from the editor's own fixture
    const editor = find<HTMLIFrameElement>(
      '#txtWalkthrough_ifr',
      readFixtureDocument('@ta-x-test-views/staff-edit-walkthrough-page/tinymce-editor.html')
    );
    document.body.append(editor);

    await run();
    required(imageViewer()).style.display = 'block';
    window.dispatchEvent(new Event('blur'));

    expect(required(imageViewer()).style.display).toBe('block');

    vi.spyOn(document, 'activeElement', 'get').mockReturnValue(editor);
    window.dispatchEvent(new Event('blur'));

    expect(required(imageViewer()).style.display).toBe('none');
  });

  test('should apply live: on, off and on again from the menu, off giving the image viewer back exactly', async () => {
    setSettings({ 'staff.walkthrough.editWalkthroughPage.improvedImageSelector': false });
    await run();

    await expectAppliesLive(settings.staff.walkthrough.editWalkthroughPage.improvedImageSelector);
  });

  test('should give the image viewer back as it was once stopped', async () => {
    enable();
    const before = required(imageViewer()).outerHTML;

    const stop = await run();
    stop();
    // An async apply's undo runs once its promise settles
    await tick();

    expect(required(imageViewer()).outerHTML).toBe(before);

    // No longer closed by a click elsewhere
    required(imageViewer()).style.display = 'block';
    find<HTMLElement>('.admin-page').click();

    expect(required(imageViewer()).style.display).toBe('block');
  });

  test('should put the walkthrough name back last in the list once what followed it has gone', async () => {
    enable();
    const stop = await run();
    // The images, and the space that followed the name, taken out while it's mounted, as the site's list refreshing
    // would. Only the Add images holder is left
    const list = find('.imageviewer');
    [...list.childNodes]
      .filter((node) => !(node instanceof Element && node.matches('.addimages')))
      .forEach((node) => node.remove());

    stop();
    await tick();

    expect([...list.children].map((child) => child.className)).toEqual(['addimages', 'itemname']);
    expect(find('.addimages a').textContent).toBe('Add images');
  });

  test("should give each image Insert with caption, and Delete only the gamer's own upload", async () => {
    area86();
    enable();

    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
    expect(buttonsOf('181800')).toEqual(['Insert Image 1 with caption', 'Delete Image 1']);
    expect(buttonsOf('181801')).toEqual(["Insert Inside the Converter's door with caption"]);
  });

  test('should read the upload window only once the selector is first opened', async () => {
    area86();
    enable();
    const fetchOk = uploadWindow();

    await run();
    await tick();

    expect(fetchOk).not.toHaveBeenCalled();
    expect(buttonsOf('181800')).toEqual(['Insert Image 1 with caption']);

    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
    required(imageViewer()).style.display = 'none';
    open();
    await tick();

    expect(fetchOk).toHaveBeenCalledOnce();
  });

  test('should read the upload window at once when the selector is already open', async () => {
    area86();
    enable();
    open();
    const fetchOk = uploadWindow();

    await run();

    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
    expect(fetchOk).toHaveBeenCalledOnce();
  });

  test('should give no image Delete when the walkthrough has no game to read the upload window for', async () => {
    const fetchOk = uploadWindow();
    setHtml('@ta-x-test-views/staff-edit-walkthrough-page/image-viewer-apostrophe.html');
    enable();

    await run();
    open();
    await tick();

    expect(buttonsOf('181800')).toEqual(['Insert Image 1 with caption']);
    expect(fetchOk).not.toHaveBeenCalled();
  });

  test("should insert the image with its name as the caption at the editor's cursor, closing the viewer", async () => {
    area86();
    enable();
    const addPageScript = vi.spyOn(taxPage, 'addPageScript');
    await run();
    required(imageViewer()).style.display = 'block';

    click(find('#iv181801 button[title="Insert with caption"]'));

    expect(addPageScript).toHaveBeenCalledOnce();
    const [, insert, args] = addPageScript.mock.calls[0];
    expect(args).toEqual([
      "[img=https://www.trueachievements.com/customimages/181801.jpg label=true]Inside the Converter's door[/img]"
    ]);
    expect(required(imageViewer()).style.display).toBe('none');

    // The page function puts it in the page's editor
    const insertContent = vi.fn();
    stubPageGlobal('tinymce', { activeEditor: { insertContent } });
    (insert as (text: string) => void)('[img]');
    expect(insertContent).toHaveBeenCalledExactlyOnceWith('[img]');
  });

  test('should delete an image once confirmed, taking it out of the list', async () => {
    area86();
    enable();
    const fetchOk = uploadWindow();
    const confirm = vi.fn(() => true);
    stubPageGlobal('confirm', confirm);
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));

    click(find('#iv181800 button[title="Delete image"]'));

    expect(confirm).toHaveBeenCalledExactlyOnceWith("Delete Image 1? This can't be undone.");
    await vi.waitFor(() => expect(document.querySelector('#iv181800')).toBeNull());
    expect(fetchOk.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1);
    expect(titles()).toEqual(["Inside the Converter's door"]);
  });

  test('should delete nothing when the delete is not confirmed', async () => {
    area86();
    enable();
    const fetchOk = uploadWindow();
    stubPageGlobal('confirm', () => false);
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));

    click(find('#iv181800 button[title="Delete image"]'));
    await tick();

    expect(fetchOk).toHaveBeenCalledOnce();
    expect(document.querySelector('#iv181800')).not.toBeNull();
  });

  test("should keep an image the site didn't delete, saying so", async () => {
    area86();
    enable();
    uploadWindow({ refuses: true });
    stubPageGlobal('confirm', () => true);
    const showToast = vi.spyOn(taxUi, 'showToast');
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));

    click(find('#iv181800 button[title="Delete image"]'));

    await vi.waitFor(() =>
      expect(showToast).toHaveBeenCalledExactlyOnceWith({
        text: "Image 1 wasn't deleted.",
        type: 'warning',
        timeoutMs: 5000
      })
    );
    expect(document.querySelector('#iv181800')).not.toBeNull();
  });

  test('should ask and post once when Delete is clicked again while its delete is under way, greying it out', async () => {
    area86();
    enable();
    const fetchOk = uploadWindow();
    // The site's answer to the delete held until the test lets it go
    let answer = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const page = readFixture('@ta-x-test-views/staff-edit-walkthrough-page/image-handler.html');
    fetchOk.mockImplementation(async (_url, options) => {
      if (options?.method !== 'POST') {
        return new Response(page);
      }

      await held;
      return new Response(page.replace('<div class="ivimage" id="iv181800">', '<div>'));
    });
    const confirm = vi.fn(() => true);
    stubPageGlobal('confirm', confirm);
    const showToast = vi.spyOn(taxUi, 'showToast');
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
    const remove = (): HTMLElement => find('#iv181800 button[title="Delete image"]');

    click(remove());
    await vi.waitFor(() => expect(remove().getAttribute('aria-disabled')).toBe('true'));
    click(remove());
    answer();

    await vi.waitFor(() => expect(document.querySelector('#iv181800')).toBeNull());
    expect(confirm).toHaveBeenCalledOnce();
    expect(fetchOk.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1);
    expect(showToast).not.toHaveBeenCalled();
  });

  test('should ask and post once for a double click on Delete, before it is redrawn', async () => {
    area86();
    enable();
    const fetchOk = uploadWindow();
    const confirm = vi.fn(() => true);
    stubPageGlobal('confirm', confirm);
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
    const remove = find('#iv181800 button[title="Delete image"]');

    // Outside act(), as the browser sends them: the second comes before Preact redraws the first's greyed-out button
    remove.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    remove.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    await vi.waitFor(() => expect(document.querySelector('#iv181800')).toBeNull());
    expect(confirm).toHaveBeenCalledOnce();
    expect(fetchOk.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1);
  });

  test("should keep the image and say it wasn't deleted when the delete's request fails", async () => {
    area86();
    enable();
    const page = readFixture('@ta-x-test-views/staff-edit-walkthrough-page/image-handler.html');
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async (_url, options) => {
      if (options?.method === 'POST') {
        throw new Error('offline');
      }

      return new Response(page);
    });
    stubPageGlobal('confirm', () => true);
    const showToast = vi.spyOn(taxUi, 'showToast');
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));

    click(find('#iv181800 button[title="Delete image"]'));

    await vi.waitFor(() =>
      expect(showToast).toHaveBeenCalledExactlyOnceWith({
        text: "Image 1 wasn't deleted.",
        type: 'warning',
        timeoutMs: 5000
      })
    );
    expect(document.querySelector('#iv181800')).not.toBeNull();
    expect(find('#iv181800 button[title="Delete image"]').hasAttribute('aria-disabled')).toBe(false);
  });

  test("should offer no Delete, saying why in the console, when the upload window can't be read", async () => {
    area86();
    enable();
    const error = new Error('offline');
    vi.spyOn(taxFetch, 'fetchOk').mockRejectedValue(error);
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    await run();
    open();

    await vi.waitFor(() =>
      expect(warn).toHaveBeenCalledExactlyOnceWith('improved-image-selector', "the upload window wasn't read", error)
    );
    expect(buttonsOf('181800')).toEqual(['Insert Image 1 with caption']);
  });

  test("should insert nothing from an image while its delete is under way, greying it out, until it's back", async () => {
    area86();
    enable();
    const fetchOk = uploadWindow({ refuses: true });
    let answer = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const page = readFixture('@ta-x-test-views/staff-edit-walkthrough-page/image-handler.html');
    fetchOk.mockImplementation(async (_url, options) => {
      if (options?.method === 'POST') {
        await held;
      }

      // Refused: the image is still listed
      return new Response(page);
    });
    stubPageGlobal('confirm', () => true);
    vi.spyOn(taxUi, 'showToast');
    const addPageScript = vi.spyOn(taxPage, 'addPageScript');
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
    const caption = (): HTMLElement => find('#iv181800 button[title="Insert with caption"]');
    const image = find('#iv181800 > a');
    // The site's own click on the image, which inserts it
    const siteClick = vi.fn();
    image.addEventListener('click', siteClick);
    const clickImage = (): MouseEvent => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      image.dispatchEvent(event);
      return event;
    };

    click(find('#iv181800 button[title="Delete image"]'));
    await vi.waitFor(() => expect(caption().getAttribute('aria-disabled')).toBe('true'));
    expect(image.getAttribute('aria-disabled')).toBe('true');
    click(caption());
    expect(clickImage().defaultPrevented).toBe(true);
    expect(siteClick).not.toHaveBeenCalled();
    expect(addPageScript).not.toHaveBeenCalled();

    answer();
    await vi.waitFor(() => expect(caption().hasAttribute('aria-disabled')).toBe(false));
    expect(image.hasAttribute('aria-disabled')).toBe(false);
    expect(clickImage().defaultPrevented).toBe(false);
    expect(siteClick).toHaveBeenCalledOnce();
  });

  test('should let Delete be tried again once the site refused it', async () => {
    area86();
    enable();
    uploadWindow({ refuses: true });
    const confirm = vi.fn(() => true);
    stubPageGlobal('confirm', confirm);
    vi.spyOn(taxUi, 'showToast');
    await run();
    open();
    await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));

    click(find('#iv181800 button[title="Delete image"]'));
    await vi.waitFor(() =>
      expect(find('#iv181800 button[title="Delete image"]').hasAttribute('aria-disabled')).toBe(false)
    );
    click(find('#iv181800 button[title="Delete image"]'));

    expect(confirm).toHaveBeenCalledTimes(2);
  });

  // The focused Delete image goes with its image: from the keyboard, the focus moves on in the list rather than to the
  // page
  describe('the focus once an image is deleted', () => {
    const deleteButton = (imageId: string): HTMLElement => find(`#iv${imageId} button[title="Delete image"]`);

    // Deletes the image from its focused Delete image, as Enter on it does
    const deleteFocused = async (imageId: string): Promise<void> => {
      deleteButton(imageId).focus();
      click(deleteButton(imageId));
      await vi.waitFor(() => expect(document.querySelector(`#iv${imageId}`)).toBeNull());
    };

    beforeEach(() => {
      area86();
      enable();
      stubPageGlobal('confirm', () => true);
    });

    test("should move to the next image's Delete image", async () => {
      uploadWindow({ bothOwn: true });
      await run();
      open();
      await vi.waitFor(() => expect(buttonsOf('181801')).toHaveLength(2));

      await deleteFocused('181801');

      expect(document.activeElement).toBe(deleteButton('181800'));
    });

    test("should move to the one before's Delete image when the last image is deleted", async () => {
      uploadWindow({ bothOwn: true });
      await run();
      open();
      await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));

      await deleteFocused('181800');

      expect(document.activeElement).toBe(deleteButton('181801'));
    });

    test('should move to Add images when no image left can be deleted', async () => {
      await run();
      open();
      await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));

      await deleteFocused('181800');

      expect(document.activeElement).toBe(find('a[title="Add images"]'));
    });

    test('should leave the focus where it was moved to while the delete was under way', async () => {
      uploadWindow({ bothOwn: true });
      const elsewhere = document.body.appendChild(document.createElement('button'));
      await run();
      open();
      await vi.waitFor(() => expect(buttonsOf('181801')).toHaveLength(2));

      deleteButton('181801').focus();
      click(deleteButton('181801'));
      elsewhere.focus();
      await vi.waitFor(() => expect(document.querySelector('#iv181801')).toBeNull());

      expect(document.activeElement).toBe(elsewhere);
    });
  });

  // The selector sits in TinyMCE's toolbar, whose keydown listener cancels Enter and Space for all inside it: a
  // cancelled key press on a button or link is never turned into its click
  describe('Enter and Space on its buttons and images', () => {
    // A stand-in for TinyMCE's toolbar listener, on an element the selector sits in, noting the keys that reach it
    const toolbarListener = (): string[] => {
      const reached: string[] = [];
      const onKeyDown = (event: KeyboardEvent) => {
        reached.push(event.key);
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
        }
      };
      document.body.addEventListener('keydown', onKeyDown);
      onTestFinished(() => document.body.removeEventListener('keydown', onKeyDown));
      return reached;
    };

    beforeEach(() => {
      area86();
      enable();
    });

    test.each([
      ['Enter', 'Delete image', 'Enter'],
      ['Space', 'Delete image', ' '],
      ['Enter', 'Insert with caption', 'Enter'],
      ['Space', 'Insert with caption', ' ']
    ])('should keep %s on %s from the toolbar', async (_, title, key) => {
      await run();
      open();
      await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
      const reached = toolbarListener();

      expect(pressKey(find(`#iv181800 button[title="${title}"]`), key).defaultPrevented).toBe(false);
      expect(reached).toEqual([]);
    });

    test('should keep Enter on an image from the toolbar', async () => {
      await run();
      const reached = toolbarListener();

      expect(pressKey(find('#iv181800 a'), 'Enter').defaultPrevented).toBe(false);
      expect(reached).toEqual([]);
    });

    test('should leave other keys, and keys elsewhere, to the toolbar', async () => {
      await run();
      open();
      await vi.waitFor(() => expect(buttonsOf('181800')).toHaveLength(2));
      const reached = toolbarListener();

      pressKey(find('#iv181800 button[title="Delete image"]'), 'Tab');
      pressKey(find('a[title="Add images"]'), 'a');
      // Space on a link scrolls the page rather than clicking it
      pressKey(find('#iv181800 a'), ' ');
      // Not on a button or link
      pressKey(find('.itemname'), 'Enter');
      expect(pressKey(document.body, 'Enter').defaultPrevented).toBe(true);
      expect(reached).toEqual(['Tab', 'a', ' ', 'Enter', 'Enter']);
    });
  });
});
