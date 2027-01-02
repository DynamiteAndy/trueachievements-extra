// Tampermonkey first: the stylesheet and settings modules read it as they load
import './tampermonkey';
import styles from '@ta-x-scss/index.scss';
import headerSignedIn from '@ta-x-test-views/home-page/signed-in-header.html?raw';
import { stylesheet } from '@ta-x-ui';

import type { Preview } from 'storybook-preact-rsbuild';

import { SitePage } from './helpers/site-page';

// Our stylesheet as the userscript adds it, on top of the site's (main.ts links them), with our root class on <body>.
// An edit to our SCSS replaces the sheet's text in place, so it shows without a reload and the sheet isn't added twice
// No top-level await here: with one, Storybook drops this file's settings (the theme, the page wrapper)
const sheetAdded = stylesheet();
import.meta.webpackHot?.accept('@ta-x-scss/index.scss', () => {
  void sheetAdded.then((sheet) => {
    sheet.textContent = styles;
  });
});

// YouTube's player starts with sound when a story plays a video (YouTubeVideo autoplays once clicked), so in Storybook
// it's muted: every check of those stories would otherwise play the video aloud
const muteVideo = (frame: HTMLIFrameElement): void => {
  if (frame.src.startsWith('https://www.youtube.com/embed/') && !frame.src.includes('mute=1')) {
    frame.src = `${frame.src}&mute=1`;
  }
};
new MutationObserver((records) =>
  records.forEach(({ addedNodes, target }) => {
    if (target instanceof HTMLIFrameElement) {
      muteVideo(target);
    }
    addedNodes.forEach((node) => {
      if (node instanceof HTMLIFrameElement) {
        muteVideo(node);
      } else if (node instanceof Element) {
        node.querySelectorAll('iframe').forEach(muteVideo);
      }
    });
  })
).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "The site's theme",
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'normal', title: 'Light' },
          { value: 'dark', title: 'Dark' }
        ],
        dynamicTitle: true
      }
    }
  },
  initialGlobals: { theme: 'dark' },
  parameters: {
    layout: 'fullscreen',
    // The page a story is on unless it names its own: the home page's header, read with the settings menu open
    sitePage: headerSignedIn
  },
  // The site's page wrapper, which carries its theme ("normal" is light), so its own styles and ours apply as on the
  // site: as captured on the page the story's `sitePage` parameter names, or picks from the story's args
  decorators: [
    (Story, { globals, args, parameters }) => {
      const sitePage = parameters.sitePage as string | ((storyArgs: typeof args) => string);

      return (
        <SitePage
          html={typeof sitePage === 'function' ? sitePage(args) : sitePage}
          theme={globals.theme === 'normal' ? 'normal' : 'dark'}
        >
          <Story />
        </SitePage>
      );
    }
  ]
};

export default preview;
