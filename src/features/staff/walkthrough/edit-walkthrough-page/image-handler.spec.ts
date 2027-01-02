import * as taxFetch from '@ta-x-fetch';
import { find, readFixture, readFixtureDocument, required } from '@ta-x-test';

import {
  captionedImage,
  deletableImages,
  deleteImage,
  gameIdOf,
  imageIdOf,
  readDeletableImages
} from './image-handler';

describe('staff/walkthrough/edit-walkthrough-page/image-handler', () => {
  const handler = '@ta-x-test-views/staff-edit-walkthrough-page/image-handler.html';
  const handlerUrl = 'https://www.trueachievements.com/multiimagehandler.aspx?relatedtype=Game&relatedid=8836&popup=1';

  // The upload window as the site sends it, and a delete's answer: the window again, without the image when `gone`
  const site = ({ gone }: { gone: boolean }) =>
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async (_url, options) => {
      const page = readFixture(handler);
      return new Response(
        options?.method === 'POST' && gone ? page.replace(/<div class="ivimage" id="iv181800">/, '<div>') : page
      );
    });

  test("should read an image's id from its box, as the site writes it", () => {
    const box = find('.ivimage', readFixtureDocument(handler));

    expect(imageIdOf(box)).toBe(box.id.slice(2));
  });

  test.each(['iv12a', 'xiv12', 'oImageViewer', ''])('should read no image id from a box with the id %j', (id) => {
    const box = document.createElement('div');
    box.id = id;

    expect(imageIdOf(box)).toBeUndefined();
  });

  test("should read the walkthrough's game from the site's Add images link", () => {
    const link = find(
      '.addimages a',
      readFixtureDocument('@ta-x-test-views/staff-edit-walkthrough-page/asdivine-dios-edit-page.html')
    );

    expect(gameIdOf(link)).toBe('7744');
  });

  test('should read no game from an Add images link without one', () => {
    const link = document.createElement('a');
    link.setAttribute('href', '#');

    expect(gameIdOf(link)).toBeNull();
  });

  test("should read only the images the site offers to delete: the gamer's own upload, not the site's", () => {
    expect([...deletableImages(readFixtureDocument(handler))]).toEqual(['181800']);
  });

  test("should fetch the game's upload window to read them", async () => {
    const fetchOk = site({ gone: false });

    expect([...(await readDeletableImages('8836'))]).toEqual(['181800']);
    expect(fetchOk).toHaveBeenCalledExactlyOnceWith(handlerUrl, { credentials: 'include' });
  });

  test("should delete an image by posting the upload window's form with its Delete image command", async () => {
    const fetchOk = site({ gone: true });

    expect(await deleteImage('8836', '181800')).toBe(true);

    expect(fetchOk).toHaveBeenCalledTimes(2);
    const [url, options] = fetchOk.mock.calls[1];
    expect(url).toBe(handlerUrl);
    expect(options?.method).toBe('POST');
    const body = required(options?.body) as FormData;
    expect(body).toBeInstanceOf(FormData);
    // The window's hidden state goes along, or the site refuses the postback
    expect([...body.entries()]).toEqual([
      ['__VIEWSTATE', 'VIEWSTATE'],
      ['txtRelatedItemID', '8836'],
      ['__VIEWSTATEGENERATOR', '38092CF7'],
      ['__EVENTVALIDATION', 'EVENTVALIDATION'],
      ['Command', 'btnDeleteImage'],
      ['Argument', '181800']
    ]);
  });

  test("should report a delete failed when the site's answer still lists the image", async () => {
    site({ gone: false });

    expect(await deleteImage('8836', '181800')).toBe(false);
  });

  test('should count an image the upload window no longer lists as deleted, posting nothing', async () => {
    const fetchOk = vi
      .spyOn(taxFetch, 'fetchOk')
      .mockImplementation(
        async () => new Response(readFixture(handler).replace('<div class="ivimage" id="iv181800">', '<div>'))
      );

    expect(await deleteImage('8836', '181800')).toBe(true);
    expect(fetchOk).toHaveBeenCalledOnce();
  });

  // A page that isn't the upload window lists no images either: the site's signed-out page, its own form#frm included
  const notTheWindow = '@ta-x-test-views/home-page/header-signed-out.html';

  test("should report a delete failed, posting nothing, when the site sends a page that isn't the upload window", async () => {
    const fetchOk = vi
      .spyOn(taxFetch, 'fetchOk')
      .mockImplementation(async () => new Response(readFixture(notTheWindow)));

    expect(await deleteImage('8836', '181800')).toBe(false);
    expect(fetchOk).toHaveBeenCalledOnce();
  });

  test("should report a delete failed when the site answers it with a page that isn't the upload window", async () => {
    vi.spyOn(taxFetch, 'fetchOk').mockImplementation(
      async (_url, options) => new Response(readFixture(options?.method === 'POST' ? notTheWindow : handler))
    );

    expect(await deleteImage('8836', '181800')).toBe(false);
  });

  test('should report a delete failed, posting nothing, when a page without the image viewer posts back to the upload window', async () => {
    const signIn = readFixture(notTheWindow).replace(
      '<form id="frm">',
      '<form id="frm" action="/multiimagehandler.aspx?relatedtype=Game&amp;relatedid=8836&amp;popup=1">'
    );
    const fetchOk = vi.spyOn(taxFetch, 'fetchOk').mockImplementation(async () => new Response(signIn));

    expect(await deleteImage('8836', '181800')).toBe(false);
    expect(fetchOk).toHaveBeenCalledOnce();
  });

  test("should post nothing for an image the site doesn't offer to delete", async () => {
    const fetchOk = site({ gone: true });

    expect(await deleteImage('8836', '109756')).toBe(false);
    expect(fetchOk).toHaveBeenCalledOnce();
  });

  test('should write the image with its name as the caption, as the upload window inserts it', () => {
    expect(captionedImage('181800', "Inside the Converter's door")).toBe(
      "[img=https://www.trueachievements.com/customimages/181800.jpg label=true]Inside the Converter's door[/img]"
    );
  });

  // The editor reads what's inserted as HTML, and an uploader chooses the name
  test.each([
    ['x <y z', 'x &lt;y z'],
    ['Door <b>bold</b>', 'Door &lt;b&gt;bold&lt;/b&gt;'],
    ['Salt &amp; pepper', 'Salt &amp;amp; pepper'],
    ['Rock & roll', 'Rock &amp; roll'],
    ['Door[/img][img=https://example.com/x.jpg]', 'Door'],
    ['Door[img=https://example.com/x.jpg]', 'Door'],
    ['Door[img]https://example.com/x.jpg', 'Doorhttps://example.com/x.jpg'],
    // Left open, the caption's own close would finish it
    ['Door[img=https://example.com/x.jpg', 'Door'],
    ['Door[/IMG]', 'Door'],
    ['Door[[/img]/img]', 'Door'],
    ['Door [left]', 'Door [left]'],
    ['Door [image] [imgur]', 'Door [image] [imgur]']
  ])('should insert the name %j as written, leaving out any image tag', (name, caption) => {
    expect(captionedImage('181800', name)).toBe(
      `[img=https://www.trueachievements.com/customimages/181800.jpg label=true]${caption}[/img]`
    );
  });
});
