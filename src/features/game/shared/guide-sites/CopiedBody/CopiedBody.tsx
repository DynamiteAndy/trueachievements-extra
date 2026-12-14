import { callAll } from '@ta-x-lib';
import { mount, mutationObserver, resizeObserver } from '@ta-x-page';
import { useLayoutEffect, useMemo, useRef } from 'preact/hooks';

import { cleanCopiedHtml } from '../copied-html';
import styles from '../styles';
import { YouTubeVideo } from '../YouTubeVideo';

import { centreFloats } from './centre-floats';
import { hideUnreadableColours, whenSettled } from './unreadable-colours';

interface CopiedBodyProps {
  // A guide's or review's text as HTML, cleaned when it was read (links made absolute, anything that could run
  // removed), and again here, as a guide stored by an older version was cleaned less
  html: string;
  // Its page on the guide site, which its links and pictures were read against
  baseUrl: string;
}

// A guide's or review's text in a post's body (the site's div.body), its videos (the cleaner's lazyYT placeholders)
// playing like the site's own, its floated pictures centred beside their text, and its author's text colours left out
// where they can't be read on the site's theme
export const CopiedBody = ({ html, baseUrl }: CopiedBodyProps) => {
  const body = useRef<HTMLDivElement>(null);
  const width = useRef<HTMLDivElement>(null);
  const cleaned = useMemo(() => cleanCopiedHtml(html, baseUrl), [html, baseUrl]);

  useLayoutEffect(() => {
    const videos = [...(body.current?.querySelectorAll<HTMLElement>('div.lazyYT[data-youtube-id]') ?? [])].flatMap(
      (placeholder) => {
        if (!placeholder.parentNode) {
          return [];
        }

        const video = mount(
          <YouTubeVideo
            id={placeholder.dataset.youtubeId ?? ''}
            list={placeholder.dataset.youtubeList}
            start={Number(placeholder.dataset.youtubeStart ?? 0)}
          />,
          placeholder.parentNode,
          placeholder
        );
        placeholder.remove();
        return [video];
      }
    );

    return () => callAll(videos.map((video) => video.unmount));
  }, [cleaned]);

  // Measured again as a picture loads or the column narrows. The column's width is read from an empty line above the
  // body, not the body itself: centring changes the body's height, and a change to what's observed in its own callback
  // is Chrome's "ResizeObserver loop" error on the site's window
  useLayoutEffect(() => {
    const element = body.current;
    const line = width.current;
    if (!element || !line) {
      return undefined;
    }

    const centre = (): void => centreFloats(element);
    centre();
    // A picture's load event doesn't bubble, so it's caught on the way down
    element.addEventListener('load', centre, true);
    const stopWatching = resizeObserver.observe(line, centre);
    return () => {
      element.removeEventListener('load', centre, true);
      stopWatching();
    };
  }, [cleaned]);

  // Checked again when the site's theme switches, which changes the background the text sits on, once its fade ends
  useLayoutEffect(() => {
    const element = body.current;
    const page = element?.closest('div.page');
    if (!element) {
      return undefined;
    }

    let stopped = false;
    hideUnreadableColours(element);
    const stopWatching = page
      ? mutationObserver.onAttributeChange(page, ['data-theme'], async () => {
          await whenSettled(element);
          if (!stopped) {
            hideUnreadableColours(element);
          }
        })
      : undefined;

    return () => {
      stopped = true;
      stopWatching?.();
    };
  }, [cleaned]);

  // The guide site's own markup: it can't be written as JSX, so it's cleaned instead
  return (
    <>
      <div ref={width} class={styles.copiedBodyWidth} />
      <div ref={body} class={`body ${styles.copiedBody}`} dangerouslySetInnerHTML={{ __html: cleaned }} />
    </>
  );
};
