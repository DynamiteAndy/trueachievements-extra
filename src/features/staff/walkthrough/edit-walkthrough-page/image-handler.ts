import { fetchOk } from '@ta-x-fetch';
import { postbackBody, siteUrl } from '@ta-x-site';

// The site's upload window for a game's images (the editor's Add images link opens it). Without its image type it lists
// every image of the game, each with the links the site gives it
const handlerUrl = (gameId: string): string =>
  `${siteUrl}/multiimagehandler.aspx?relatedtype=Game&relatedid=${gameId}&popup=1`;

// The walkthrough's game, from the site's Add images link: javascript:LaunchChild('…&relatedid=<game id>…'). Matched
// in the href itself, as a javascript: href can't be read as an address
export const gameIdOf = (imageLink: HTMLElement): string | null =>
  /[?&]relatedid=(\d+)/.exec(imageLink.getAttribute('href') ?? '')?.[1] ?? null;

// An image's id, from its box's id (iv<id>) in the selector and the upload window alike
export const imageIdOf = (box: Element | null): string | undefined => /^iv(\d+)$/.exec(box?.id ?? '')?.[1];

// The images the upload window offers to delete (the site gives the link only on the gamer's own uploads)
export const deletableImages = (page: Document): Set<string> =>
  new Set(
    [...page.querySelectorAll('.ivimage a[title="Delete image"]')]
      .map((link) => imageIdOf(link.closest('.ivimage')))
      .filter((id) => id !== undefined)
  );

const fetchHandler = async (gameId: string): Promise<Document> => {
  const response = await fetchOk(handlerUrl(gameId), { credentials: 'include' });
  return new DOMParser().parseFromString(await response.text(), 'text/html');
};

// The ids of the game's images the signed-in gamer may delete
export const readDeletableImages = async (gameId: string): Promise<Set<string>> =>
  deletableImages(await fetchHandler(gameId));

// The upload window's own form, by the image viewer it holds: every site page has a form#frm, a sign-in page may post
// back to the window's address, and either lists no images, which mustn't read as the image gone
const uploadForm = (page: Document): HTMLFormElement | null =>
  page.querySelector<HTMLFormElement>('form#frm:has(#oImageViewer)');

// Deletes an image as the upload window's Delete image link does, posting its form with the link's command, from a
// fresh copy of the window (its form's hidden state). The site's own confirm is the link's; the caller asks first.
// True once the upload window no longer lists the image, already gone (deleted elsewhere) included
export const deleteImage = async (gameId: string, imageId: string): Promise<boolean> => {
  const page = await fetchHandler(gameId);
  const form = uploadForm(page);
  if (!form) {
    return false;
  }

  if (page.querySelector(`#iv${imageId}`) === null) {
    return true;
  }

  if (!deletableImages(page).has(imageId)) {
    return false;
  }

  // As the browser submits it: multipart, as the window's form uploads files
  const body = new FormData();
  postbackBody(form, { command: 'btnDeleteImage', argument: imageId }).forEach((value, key) => {
    body.append(key, value);
  });

  const response = await fetchOk(new URL(form.getAttribute('action') ?? '', handlerUrl(gameId)).href, {
    method: 'POST',
    body,
    credentials: 'include'
  });
  const answer = new DOMParser().parseFromString(await response.text(), 'text/html');

  return uploadForm(answer) !== null && answer.querySelector(`#iv${imageId}`) === null;
};

// What the upload window's Insert with caption inserts: the full-size image with its name as the caption, which a
// walkthrough shows under the image once saved
export const captionedImage = (imageId: string, name: string): string =>
  `[img=${siteUrl}/customimages/${imageId}.jpg label=true]${asCaption(name)}[/img]`;

const imageTag = /\[\/?img\b[^\]]*\]?/gi;

// The editor reads the insert as HTML, and the site turns an image tag anywhere in the caption into an image of its
// own, from any address; removing one can join the pieces of another, so remove until none are left
const asCaption = (name: string): string => {
  let caption = name;
  for (let before = ''; before !== caption;) {
    before = caption;
    caption = caption.replace(imageTag, '');
  }

  return caption.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
};
