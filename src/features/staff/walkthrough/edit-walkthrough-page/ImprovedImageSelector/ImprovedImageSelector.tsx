import { logger } from '@ta-x-lib';
import { addClasses, addPageScript, moveInto, mutationObserver } from '@ta-x-page';
import { showToast } from '@ta-x-ui';
import { createPortal } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';

import { captionedImage, deleteImage, gameIdOf, imageIdOf, readDeletableImages } from '../image-handler';
import { ImageActions } from '../ImageActions';
import { ImageTitle } from '../ImageTitle';
import { retryThumbnails } from '../retry-thumbnails';
import styles from '../styles';

import type { ThumbnailRetries } from '../retry-thumbnails';

// An image's name from its title, which the site writes as '<name>' uploaded by <gamer> <date>. The name can hold
// apostrophes of its own ("Boss's Lair"), so it runs to the quote before " uploaded by". Any other title is shown as it
// is
const imageName = (title: string): string => /^'(.*)' uploaded by /.exec(title)?.[1] ?? title;

// Puts text at the editor's cursor, as the site's own click on an image does: a page function (page/page-script.ts),
// as the editor is the page's
const insertInEditor = (content: string): void => {
  addPageScript(
    'ta-x-image-selector-insert',
    (text: string) => {
      (
        window as Window & { tinymce?: { activeEditor?: { insertContent: (value: string) => void } } }
      ).tinymce?.activeEditor?.insertContent(text);
    },
    [content]
  ).remove();
};

const notDeleted = (name: string): void => {
  showToast({ text: `${name} wasn't deleted.`, type: 'warning', timeoutMs: 5000 });
};

const imageContainerId = 'oWalkthroughImageViewer';
// The id the site sometimes writes, with a leading space
const mistypedImageContainerId = ` ${imageContainerId}`;
// Through a function, as the React lint's immutability rule refuses assigning to a prop inside the component (the
// prop is the site's element, which is ours to change)
const setId = (element: HTMLElement, id: string): void => {
  element.id = id;
};

interface ImprovedImageSelectorProps {
  // The site's image selector popup (#oWalkthroughImageViewer, or the same with a leading space). The site opens it
  // (inline display: block) from the editor's Add Image button
  imageContainer: HTMLElement;
  // Its list of images
  imageViewer: HTMLElement;
  // Its Add images link
  imageLink: HTMLElement;
}

// A controller for the site's image selector: it renders a sticky header before the images, holding the site's
// walkthrough name and Add images link, and under each image its name, with Insert with caption and, on the gamer's own
// uploads, Delete image buttons. It closes the selector on a click elsewhere or when the editor takes focus. Its id is
// corrected where the site wrote it with a leading space, for our styles. The site's elements it moves, and that id, go
// back as they were on unmount; a deleted image's box stays gone, as a reload would leave it out
export const ImprovedImageSelector = ({ imageContainer, imageViewer, imageLink }: ImprovedImageSelectorProps) => {
  const header = useRef<HTMLDivElement>(null);
  const images = useMemo(
    () =>
      [...imageViewer.querySelectorAll<HTMLElement>('.ivimage')].flatMap((box) => {
        const anchor = box.querySelector<HTMLElement>('a');
        const id = imageIdOf(box);
        return anchor && id ? [{ box, anchor, id, name: imageName(anchor.querySelector('img')?.title ?? '') }] : [];
      }),
    [imageViewer]
  );
  const gameId = useMemo(() => gameIdOf(imageLink), [imageLink]);

  // A new upload's thumbnail can fail to load at first, as the site hasn't written it yet: a placeholder until then
  const thumbnailRetriesRef = useRef<ThumbnailRetries | undefined>(undefined);
  useLayoutEffect(() => {
    const retries = retryThumbnails(images.flatMap(({ anchor }) => anchor.querySelector('img') ?? []));
    thumbnailRetriesRef.current = retries;
    return retries.stop;
  }, [images]);
  // The images the site lets the gamer delete (their own uploads), read from its upload window; none until it answers
  const [deletable, setDeletable] = useState<ReadonlySet<string>>(new Set());
  const [deleted, setDeleted] = useState<ReadonlySet<string>>(new Set());
  // The images whose delete is under way: drawn greyed out, and kept in a ref too, as a second click can come before
  // the redraw
  const [deleting, setDeleting] = useState<ReadonlySet<string>>(new Set());
  const underWay = useRef(new Set<string>());
  // The deleted image whose Delete image had the focus, which goes with it
  const focusedOnDeletedRef = useRef<string | undefined>(undefined);

  // The upload window is read, and failed thumbnails asked for again, from the selector's first opening, not on every
  // visit to the edit page
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (opened) {
      return undefined;
    }

    const whenOpen = () => {
      if (imageContainer.style.display === 'block') {
        setOpened(true);
      }
    };
    // It may have been opened between the first render and this
    whenOpen();
    return mutationObserver.onAttributeChange(imageContainer, ['style'], whenOpen);
  }, [imageContainer, opened]);

  useEffect(() => {
    if (opened) {
      thumbnailRetriesRef.current?.start();
    }
  }, [images, opened]);

  useEffect(() => {
    if (!gameId || !opened) {
      return undefined;
    }

    let current = true;
    readDeletableImages(gameId)
      .then((ids) => current && setDeletable(ids))
      .catch((error: unknown) => logger.warn('improved-image-selector', "the upload window wasn't read", error));
    return () => {
      current = false;
    };
  }, [gameId, opened]);

  // A deleted image is gone from the site: its box goes too, as a reload would leave it out. The focus its Delete image
  // had moves to the next image's, the one before's for the last, or Add images when none is left to delete, so the
  // keyboard keeps its place in the selector
  useLayoutEffect(() => {
    images.filter(({ id }) => deleted.has(id)).forEach(({ box }) => box.remove());

    const from = images.findIndex(({ id }) => id === focusedOnDeletedRef.current);
    focusedOnDeletedRef.current = undefined;
    if (from === -1) {
      return;
    }

    // A deleted image's box has no buttons left
    const deleteOf = ({ box }: (typeof images)[number]) =>
      box.querySelector<HTMLElement>('button[title="Delete image"]');
    const next = [...images.slice(from + 1), ...images.slice(0, from).reverse()].map(deleteOf).find(Boolean);
    (next ?? imageLink).focus();
  }, [images, deleted, imageLink]);

  // An image being deleted can't be inserted: the site's own click on it is stopped, and it's greyed out
  useLayoutEffect(() => {
    const going = images.filter(({ id }) => deleting.has(id));
    going.forEach(({ anchor }) => anchor.setAttribute('aria-disabled', 'true'));
    return () => going.forEach(({ anchor }) => anchor.removeAttribute('aria-disabled'));
  }, [images, deleting]);
  useLayoutEffect(() => {
    // Before the site's, and from the ref, as a click can come before the redraw
    const onClick = (event: MouseEvent) => {
      const box = event.target instanceof Element ? event.target.closest('.ivimage') : null;
      const image = images.find((candidate) => candidate.box === box);
      if (image && underWay.current.has(image.id) && image.anchor.contains(event.target as Node)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    imageViewer.addEventListener('click', onClick, true);
    return () => imageViewer.removeEventListener('click', onClick, true);
  }, [images, imageViewer]);

  const insertWithCaption = (id: string, name: string) => () => {
    insertInEditor(captionedImage(id, name));
    imageContainer.style.display = 'none';
  };

  const deleteConfirmed = async (id: string, name: string): Promise<void> => {
    // The site's own link asks first; its post, made here, doesn't
    if (!gameId || underWay.current.has(id) || !window.confirm(`Delete ${name}? This can't be undone.`)) {
      return;
    }

    underWay.current.add(id);
    setDeleting(new Set(underWay.current));
    try {
      if (await deleteImage(gameId, id)) {
        // Not when the focus was moved elsewhere while the delete was under way
        if (images.find((image) => image.id === id)?.box.contains(document.activeElement)) {
          focusedOnDeletedRef.current = id;
        }
        setDeleted((ids) => new Set([...ids, id]));
      } else {
        notDeleted(name);
      }
    } catch (error) {
      notDeleted(name);
      logger.warn('improved-image-selector', "the image wasn't deleted", error);
    } finally {
      underWay.current.delete(id);
      setDeleting(new Set(underWay.current));
    }
  };
  const remove = (id: string, name: string) => () => {
    void deleteConfirmed(id, name);
  };

  useLayoutEffect(() => {
    if (imageContainer.id !== mistypedImageContainerId) {
      return undefined;
    }

    setId(imageContainer, imageContainerId);
    return () => setId(imageContainer, mistypedImageContainerId);
  }, [imageContainer]);

  useLayoutEffect(() => {
    // Only the site opens it, so only closing is ours
    const hide = () => {
      if (imageContainer.style.display === 'block') {
        imageContainer.style.display = 'none';
      }
    };
    const onClick = ({ target }: MouseEvent) => {
      // Not its own clicks, nor the editor's Add Image button opening it. Any element counts, an icon drawn in SVG too
      if (
        target instanceof Element &&
        !imageContainer.contains(target) &&
        !target.closest("[aria-label='Add Image']")
      ) {
        hide();
      }
    };
    // From the keyboard: Escape closes it and gives the focus back to Add Image, which opened it (its images are
    // links, so the focus may be in it); the focus going on past it to the page closes it too
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && imageContainer.style.display === 'block') {
        event.preventDefault();
        hide();
        document.querySelector<HTMLElement>("[aria-label='Add Image'] button, [aria-label='Add Image']")?.focus();
      }
    };
    // It sits in TinyMCE's toolbar, which cancels Enter and Space for all inside it, so its buttons and images would
    // never be clicked from the keyboard: those keys stop here, the rest go on. Space only for buttons, as on a link it
    // scrolls the page
    const onOwnKeyDown = (event: KeyboardEvent) => {
      const control = event.target instanceof Element ? event.target.closest('a, button') : null;
      if (control && (event.key === 'Enter' || (event.key === ' ' && control.tagName === 'BUTTON'))) {
        event.stopPropagation();
      }
    };
    const onFocusOut = ({ relatedTarget }: FocusEvent) => {
      if (relatedTarget instanceof Node && !imageContainer.contains(relatedTarget)) {
        hide();
      }
    };
    // A click in the editor goes to its iframe, so the page only sees its window lose focus
    const onBlur = () => {
      if (document.activeElement === document.querySelector('#txtWalkthrough_ifr')) {
        hide();
      }
    };

    const moved = [imageViewer.querySelector('.itemname, .noimages'), imageLink].filter((node) => node !== null);

    const giveClassBack = addClasses(imageContainer, styles.improvedImageSelector);
    const putBack = header.current ? moveInto(header.current, moved) : () => undefined;
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeyDown);
    imageContainer.addEventListener('keydown', onOwnKeyDown);
    imageContainer.addEventListener('focusout', onFocusOut);
    window.addEventListener('blur', onBlur);

    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKeyDown);
      imageContainer.removeEventListener('keydown', onOwnKeyDown);
      imageContainer.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('blur', onBlur);
      giveClassBack();
      putBack();
    };
  }, [imageContainer, imageViewer, imageLink]);

  return (
    <>
      <div ref={header} class={styles.improvedImageSelectorContainer} />
      {images
        .filter(({ id }) => !deleted.has(id))
        .flatMap(({ box, anchor, id, name }) => [
          createPortal(<ImageTitle title={name} />, anchor),
          createPortal(
            <ImageActions
              name={name}
              onInsertWithCaption={insertWithCaption(id, name)}
              onDelete={deletable.has(id) ? remove(id, name) : undefined}
              deleting={deleting.has(id)}
            />,
            box
          )
        ])}
    </>
  );
};
